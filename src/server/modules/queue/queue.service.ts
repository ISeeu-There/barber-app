import { Types } from 'mongoose';
import { unitOfWork } from '../../core/database/unitOfWork.ts';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../core/errors/AppError.ts';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { formatDateKey, formatDisplayDateFromKey } from '../../core/utils/dateKey.ts';
import { outboxRepo } from '../../infrastructure/outbox/outbox.repo.ts';
import { triggerOutboxRelay } from '../../infrastructure/outbox/outboxRelay.ts';
import { auditService } from '../admin/audit.service.ts';
import {
  AppointmentDocument,
  AppointmentModel,
} from '../appointments/appointment.model.ts';
import {
  assertValidBookingTransition,
  assertValidQueueTransition,
} from '../appointments/appointment.stateMachine.ts';
import { BarberDocument } from '../barbers/barber.model.ts';
import { barberRepo } from '../barbers/barber.repo.ts';
import { NotificationDeliveryStatus, NotificationModel } from '../notifications/notification.model.ts';
import { notificationService } from '../notifications/notification.service.ts';
import { UserModel } from '../users/user.model.ts';
import {
  BarberDailyQueueDTO,
  BarberQueueCustomerItemDTO,
  ClientLiveQueueDTO,
} from './queue.dto.ts';
import { getQueuePolicyStrategy } from './queuePolicy.strategy.ts';
import { QueueSessionModel } from './queueSession.model.ts';

export class QueueService {
  private async resolveAuthorizedBarber(
    barberIdOrSlug: string,
    actor: AuthenticatedUser
  ): Promise<BarberDocument> {
    const barber = await barberRepo.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');

    if (actor.role === 'barber' && barber.userId.toString() === actor.userId) {
      return barber;
    }
    throw new ForbiddenError('Only the owning barber can manage this barber queue.');
  }

  private async resolveBarberForAppointment(
    appointment: AppointmentDocument,
    actor: AuthenticatedUser
  ): Promise<BarberDocument> {
    const barber = await barberRepo.findByIdOrSlug(appointment.barberId.toString());
    if (!barber) throw new NotFoundError('Barber not found');

    if (actor.role === 'barber' && barber.userId.toString() === actor.userId) {
      return barber;
    }
    throw new ForbiddenError('You can only manage queue entries on your own chair.');
  }

  async getBarberDailyQueue(
    barberIdOrSlug: string,
    dateKeyRaw: string | undefined,
    actor: AuthenticatedUser
  ): Promise<BarberDailyQueueDTO> {
    const barber = await this.resolveAuthorizedBarber(barberIdOrSlug, actor);
    const dateKey = dateKeyRaw || formatDateKey(new Date());
    const displayDate = formatDisplayDateFromKey(dateKey);

    const [sessionDoc, appointments] = await Promise.all([
      QueueSessionModel.findOne({ barberId: barber._id, dateKey }).lean(),
      AppointmentModel.find({ barberId: barber._id, dateKey })
        .sort({ queueNumber: 1 })
        .lean(),
    ]);

    const clientIds = Array.from(new Set(appointments.map((a) => a.clientId.toString())));
    const aptIds = appointments.map((a) => a._id);

    const [clients, notifications] = await Promise.all([
      UserModel.find({ _id: { $in: clientIds } }).select('name phone').lean(),
      NotificationModel.find({
        appointmentId: { $in: aptIds },
        type: 'turn_approaching',
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const clientMap = new Map(clients.map((c) => [c._id.toString(), c]));
    const notifMap = new Map<string, NotificationDeliveryStatus>();
    for (const n of notifications) {
      const key = n.appointmentId.toString();
      if (!notifMap.has(key)) {
        notifMap.set(key, n.deliveryStatus);
      }
    }

    const policy = getQueuePolicyStrategy(barber.capacityConfig.queuePolicy);
    const positions = sessionDoc ? policy.computePositions(sessionDoc.entries) : [];
    const posMap = new Map(positions.map((p) => [p.appointmentId, p.positionInQueue]));

    const override = barber.dateOverrides.find((o) => o.dateKey === dateKey);
    const maxCapacity =
      override?.maxClientsOverride !== undefined
        ? override.maxClientsOverride
        : barber.capacityConfig.maxClientsPerDay;

    const customers: BarberQueueCustomerItemDTO[] = appointments.map((apt) => {
      const client = clientMap.get(apt.clientId.toString());
      const aptId = apt._id.toString();
      const canNotify =
        apt.bookingStatus === 'confirmed' &&
        apt.queueStatus === 'waiting' &&
        !apt.notifiedAt;

      return {
        appointmentId: aptId,
        queueNumber: apt.queueNumber,
        clientId: apt.clientId.toString(),
        clientName: client?.name || 'Client',
        clientPhone: client?.phone || '',
        serviceName: apt.serviceSnapshot.name,
        durationMinutes: apt.serviceSnapshot.durationMinutes,
        price: apt.serviceSnapshot.price,
        bookingStatus: apt.bookingStatus,
        queueStatus: apt.queueStatus,
        checkInStatus: apt.checkInStatus,
        positionInQueue: posMap.get(aptId) ?? null,
        isNotified: Boolean(apt.notifiedAt) || apt.queueStatus === 'notified',
        notifiedAt: apt.notifiedAt?.toISOString(),
        notificationDeliveryStatus: notifMap.get(aptId),
        checkedInAt: apt.checkedInAt?.toISOString(),
        startedAt: apt.startedAt?.toISOString(),
        completedAt: apt.completedAt?.toISOString(),
        bookingCreatedAt: apt.createdAt.toISOString(),
        canNotify,
      };
    });

    const waitingEntriesCount = appointments.filter(
      (a) => a.queueStatus === 'waiting' || a.queueStatus === 'notified'
    ).length;

    return {
      barberId: barber._id.toString(),
      barberName: barber.name,
      chairNumber: barber.chairNumber,
      dateKey,
      dateString: displayDate.fullDate,
      sessionStatus: sessionDoc?.status || 'open',
      queuePolicy: barber.capacityConfig.queuePolicy,
      maxCapacity,
      activeBookingsCount: sessionDoc?.activeBookingsCount ?? 0,
      lastIssuedTicket: sessionDoc?.lastIssuedTicket ?? 0,
      currentServing: sessionDoc?.currentServing ?? null,
      estimatedWaitMinutes: waitingEntriesCount * 15,
      customers,
    };
  }

  async getClientLiveQueue(
    appointmentId: string,
    actor: AuthenticatedUser
  ): Promise<ClientLiveQueueDTO> {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }
    const appointment = await AppointmentModel.findById(appointmentId).lean();
    if (!appointment) throw new NotFoundError('Appointment not found');

    if (actor.role === 'admin') {
      throw new ForbiddenError('Admin role can only manage sessions for barbers and their users.');
    }
    if (actor.role === 'client' && appointment.clientId.toString() !== actor.userId) {
      throw new ForbiddenError('You do not have access to this queue ticket.');
    }

    const barber = await barberRepo.findByIdOrSlug(appointment.barberId.toString());
    if (!barber) throw new NotFoundError('Barber not found');

    if (actor.role === 'barber' && barber.userId.toString() !== actor.userId) {
      throw new ForbiddenError('You can only view queues for your own chair.');
    }

    const [sessionDoc, latestNotif] = await Promise.all([
      QueueSessionModel.findOne({
        barberId: barber._id,
        dateKey: appointment.dateKey,
      }).lean(),
      NotificationModel.findOne({
        appointmentId: appointment._id,
        type: 'turn_approaching',
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const policy = getQueuePolicyStrategy(barber.capacityConfig.queuePolicy);
    const allEntries = sessionDoc?.entries || [];
    const positions = policy.computePositions(allEntries);
    const myPos = positions.find((p) => p.appointmentId === appointment._id.toString());

    const currentPosition = myPos ? myPos.positionInQueue : null;
    const peopleAhead = myPos ? myPos.peopleAhead : 0;

    const isCheckedIn = appointment.checkInStatus === 'checked_in';
    const isNotified = Boolean(appointment.notifiedAt) || appointment.queueStatus === 'notified';

    let statusBannerMessage = `${peopleAhead} ${peopleAhead === 1 ? 'person' : 'people'} ahead of you`;
    if (appointment.queueStatus === 'completed') {
      statusBannerMessage = 'Service completed! Thank you for visiting Barberly.';
    } else if (appointment.queueStatus === 'cancelled') {
      statusBannerMessage = 'This booking has been cancelled.';
    } else if (appointment.queueStatus === 'skipped') {
      statusBannerMessage = 'Ticket skipped (no-show). Speak with your barber to rejoin.';
    } else if (appointment.queueStatus === 'in_service') {
      statusBannerMessage = `It's your turn! Chair ${barber.chairNumber} is ready for you now.`;
    } else if (isNotified) {
      statusBannerMessage = "It's almost your turn! Please head to the barbershop.";
    }

    const avgMinutes = Math.max(10, Math.round(appointment.serviceSnapshot.durationMinutes * 0.5));
    const estimatedWaitMinutes =
      appointment.queueStatus === 'in_service' ||
      appointment.queueStatus === 'completed' ||
      appointment.queueStatus === 'cancelled'
        ? 0
        : peopleAhead * avgMinutes;

    const sanitizedEntries = allEntries
      .filter((e) => e.status !== 'cancelled')
      .sort((a, b) => a.queueNumber - b.queueNumber)
      .map((e) => ({
        appointmentId: e.appointmentId.toString(),
        queueNumber: e.queueNumber,
        status: e.status,
        checkInStatus: e.checkInStatus,
        isCurrentUser: e.appointmentId.toString() === appointment._id.toString(),
        label:
          e.appointmentId.toString() === appointment._id.toString()
            ? 'You'
            : `Ticket #${e.queueNumber}`,
      }));

    const displayDate = formatDisplayDateFromKey(appointment.dateKey);

    return {
      appointmentId: appointment._id.toString(),
      barber: {
        id: barber._id.toString(),
        name: barber.name,
        role: barber.roleTitle,
        chairNumber: barber.chairNumber,
        avatar: barber.avatar,
        rating: barber.rating,
      },
      dateKey: appointment.dateKey,
      dateString: displayDate.fullDate,
      serviceName: appointment.serviceSnapshot.name,
      durationMinutes: appointment.serviceSnapshot.durationMinutes,
      price: appointment.serviceSnapshot.price,
      queueNumber: appointment.queueNumber,
      currentPosition,
      peopleAhead,
      currentServing: sessionDoc?.currentServing ?? null,
      bookingStatus: appointment.bookingStatus,
      queueStatus: appointment.queueStatus,
      checkInStatus: appointment.checkInStatus,
      isCheckedIn,
      isNotified,
      notifiedAt: appointment.notifiedAt?.toISOString(),
      notificationDeliveryStatus: latestNotif?.deliveryStatus,
      checkedInAt: appointment.checkedInAt?.toISOString(),
      startedAt: appointment.startedAt?.toISOString(),
      completedAt: appointment.completedAt?.toISOString(),
      estimatedWaitMinutes,
      statusBannerMessage,
      entries: sanitizedEntries,
    };
  }

  /**
   * Action 1: Check In (Barber/Admin or owning Client)
   */
  async checkIn(appointmentId: string, actor: AuthenticatedUser) {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }

    const updated = await unitOfWork.runInTransaction(async (session) => {
      const existing = await AppointmentModel.findById(appointmentId, null, { session });
      if (!existing) throw new NotFoundError('Appointment not found');

      if (actor.role === 'admin') {
        throw new ForbiddenError('Admin role can only manage sessions for barbers and their users.');
      }
      if (actor.role === 'client') {
        if (existing.clientId.toString() !== actor.userId) {
          throw new ForbiddenError('Cannot check in another client.');
        }
      } else {
        await this.resolveBarberForAppointment(existing, actor);
      }

      if (existing.bookingStatus !== 'confirmed') {
        throw new ConflictError('Only confirmed bookings can be checked in.');
      }
      if (existing.checkInStatus === 'checked_in') {
        return existing; // Idempotent check-in
      }

      const now = new Date();
      const doc = await AppointmentModel.findOneAndUpdate(
        { _id: existing._id, checkInStatus: 'not_checked_in', bookingStatus: 'confirmed' },
        { $set: { checkInStatus: 'checked_in', checkedInAt: now } },
        { returnDocument: 'after', session }
      );
      if (!doc) throw new ConflictError('Appointment changed concurrently; please retry.');

      await QueueSessionModel.updateOne(
        {
          barberId: existing.barberId,
          dateKey: existing.dateKey,
          'entries.appointmentId': existing._id,
        },
        {
          $set: {
            'entries.$.checkInStatus': 'checked_in',
            'entries.$.checkedInAt': now,
          },
          $inc: { version: 1 },
        },
        { session }
      );

      await outboxRepo.enqueue(
        {
          eventType: 'ClientCheckedIn',
          aggregateType: 'Appointment',
          aggregateId: doc._id.toString(),
          payload: {
            appointmentId: doc._id.toString(),
            barberId: doc.barberId.toString(),
            clientId: doc.clientId.toString(),
            dateKey: doc.dateKey,
            queueNumber: doc.queueNumber,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_CLIENT_CHECKED_IN',
          entityType: 'Appointment',
          entityId: doc._id.toString(),
          before: { checkInStatus: 'not_checked_in' },
          after: { checkInStatus: 'checked_in', checkedInAt: now.toISOString() },
        },
        session
      );

      return doc;
    });

    triggerOutboxRelay();
    return updated;
  }

  /**
   * Action 2: Explicit Barber Notify (Green button) - prevents accidental duplicates
   */
  async notifyClient(
    appointmentId: string,
    actor: AuthenticatedUser,
    idempotencyKey?: string
  ) {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }

    const txResult = await unitOfWork.runInTransaction(async (session) => {
      const existing = await AppointmentModel.findById(appointmentId, null, { session });
      if (!existing) throw new NotFoundError('Appointment not found');

      const barber = await this.resolveBarberForAppointment(existing, actor);

      if (existing.bookingStatus !== 'confirmed') {
        throw new ConflictError('Only confirmed bookings can be notified.');
      }

      const stableKey = idempotencyKey || `notify:${existing._id.toString()}`;

      // If client was already notified: support safe replay ONLY with matching explicit idempotencyKey,
      // otherwise reject duplicate notification attempts
      if (existing.notifiedAt || existing.queueStatus === 'notified') {
        const prevNotif = await NotificationModel.findOne(
          {
            appointmentId: existing._id,
            type: 'turn_approaching',
            channel: 'in_app',
          },
          null,
          { session }
        );
        if (idempotencyKey && prevNotif?.idempotencyKey === idempotencyKey) {
          return { doc: existing, barber, notification: prevNotif, replay: true };
        }
        throw new ConflictError(
          'Client has already been notified for this appointment.',
          'ALREADY_NOTIFIED'
        );
      }

      assertValidQueueTransition(existing.queueStatus, 'notified');

      const now = new Date();
      const updated = await AppointmentModel.findOneAndUpdate(
        {
          _id: existing._id,
          bookingStatus: 'confirmed',
          queueStatus: 'waiting',
          notifiedAt: { $exists: false },
        },
        {
          $set: {
            queueStatus: 'notified',
            notifiedAt: now,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!updated) {
        throw new ConflictError(
          'Client was already notified or status changed concurrently.',
          'ALREADY_NOTIFIED'
        );
      }

      await QueueSessionModel.updateOne(
        {
          barberId: existing.barberId,
          dateKey: existing.dateKey,
          'entries.appointmentId': existing._id,
        },
        {
          $set: {
            'entries.$.status': 'notified',
            'entries.$.notifiedAt': now,
          },
          $inc: { version: 1 },
        },
        { session }
      );

      const title = `Ticket #${updated.queueNumber} — Almost Your Turn!`;
      const message = "It's almost your turn! Please head to the barbershop.";

      const notification = await notificationService.createInAppNotification(
        {
          recipientId: updated.clientId,
          appointmentId: updated._id,
          barberId: barber._id,
          type: 'turn_approaching',
          title,
          message,
          idempotencyKey: stableKey,
        },
        session
      );

      await outboxRepo.enqueue(
        {
          eventType: 'ClientNotified',
          aggregateType: 'Appointment',
          aggregateId: updated._id.toString(),
          payload: {
            appointmentId: updated._id.toString(),
            barberId: barber._id.toString(),
            clientId: updated.clientId.toString(),
            dateKey: updated.dateKey,
            queueNumber: updated.queueNumber,
            notifiedAt: now.toISOString(),
            message,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_CLIENT_NOTIFIED',
          entityType: 'Appointment',
          entityId: updated._id.toString(),
          before: { queueStatus: existing.queueStatus, notifiedAt: null },
          after: { queueStatus: 'notified', notifiedAt: now.toISOString() },
        },
        session
      );

      return { doc: updated, barber, notification, replay: false };
    });

    if (!txResult.replay) {
      triggerOutboxRelay();
      // Dispatch Push Notification asynchronously outside the DB transaction
      void notificationService.dispatchPushNotificationAsync({
        recipientId: txResult.doc.clientId.toString(),
        appointmentId: txResult.doc._id.toString(),
        barberId: txResult.barber._id.toString(),
        type: 'turn_approaching',
        title: txResult.notification.title,
        message: txResult.notification.message,
        idempotencyKey: txResult.notification.idempotencyKey,
      });
    }

    return {
      appointmentId: txResult.doc._id.toString(),
      queueNumber: txResult.doc.queueNumber,
      queueStatus: txResult.doc.queueStatus,
      notifiedAt: txResult.doc.notifiedAt?.toISOString(),
      deliveryStatus: txResult.notification.deliveryStatus,
      idempotentReplay: txResult.replay,
    };
  }

  /**
   * Action 2b: Notify Next Eligible Client according to QueuePolicyStrategy
   */
  async notifyNextEligible(
    barberIdOrSlug: string,
    dateKeyRaw: string | undefined,
    actor: AuthenticatedUser
  ) {
    const barber = await this.resolveAuthorizedBarber(barberIdOrSlug, actor);
    const dateKey = dateKeyRaw || formatDateKey(new Date());

    const sessionDoc = await QueueSessionModel.findOne({
      barberId: barber._id,
      dateKey,
    }).lean();

    if (!sessionDoc) {
      throw new NotFoundError('No queue session found for this date.');
    }

    const policy = getQueuePolicyStrategy(barber.capacityConfig.queuePolicy);
    const nextEntry = policy.selectNextEligibleToNotify(sessionDoc.entries);
    if (!nextEntry) {
      throw new ConflictError('No eligible un-notified clients waiting in the queue.');
    }

    return this.notifyClient(nextEntry.appointmentId.toString(), actor);
  }

  /**
   * Action 3: Start Service (Atomic lock preventing two clients served simultaneously)
   */
  async startService(appointmentId: string, actor: AuthenticatedUser) {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }

    const updated = await unitOfWork.runInTransaction(async (session) => {
      const existing = await AppointmentModel.findById(appointmentId, null, { session });
      if (!existing) throw new NotFoundError('Appointment not found');

      await this.resolveBarberForAppointment(existing, actor);
      assertValidQueueTransition(existing.queueStatus, 'in_service');

      // Atomic chair check: QueueSession.currentServing MUST be null
      const sessionLock = await QueueSessionModel.findOneAndUpdate(
        {
          barberId: existing.barberId,
          dateKey: existing.dateKey,
          $or: [{ currentServing: null }, { currentServing: { $exists: false } }],
        },
        {
          $set: {
            currentServing: existing.queueNumber,
          },
          $inc: { version: 1 },
        },
        { returnDocument: 'after', session }
      );

      if (!sessionLock) {
        throw new ConflictError(
          'Another client is already in service on this chair. Complete the current service first.',
          'CHAIR_BUSY'
        );
      }

      const now = new Date();
      const doc = await AppointmentModel.findOneAndUpdate(
        {
          _id: existing._id,
          bookingStatus: 'confirmed',
          queueStatus: { $in: ['waiting', 'notified'] },
        },
        {
          $set: {
            queueStatus: 'in_service',
            checkInStatus: 'checked_in',
            checkedInAt: existing.checkedInAt || now,
            startedAt: now,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!doc) {
        throw new ConflictError('Appointment status changed concurrently; please retry.');
      }

      await QueueSessionModel.updateOne(
        {
          _id: sessionLock._id,
          'entries.appointmentId': doc._id,
        },
        {
          $set: {
            'entries.$.status': 'in_service',
            'entries.$.checkInStatus': 'checked_in',
            'entries.$.checkedInAt': doc.checkedInAt,
            'entries.$.startedAt': now,
          },
        },
        { session }
      );

      await outboxRepo.enqueue(
        {
          eventType: 'ServiceStarted',
          aggregateType: 'Appointment',
          aggregateId: doc._id.toString(),
          payload: {
            appointmentId: doc._id.toString(),
            barberId: doc.barberId.toString(),
            clientId: doc.clientId.toString(),
            dateKey: doc.dateKey,
            queueNumber: doc.queueNumber,
            startedAt: now.toISOString(),
          },
        },
        session
      );

      await outboxRepo.enqueue(
        {
          eventType: 'QueueAdvanced',
          aggregateType: 'QueueSession',
          aggregateId: sessionLock._id.toString(),
          payload: {
            barberId: doc.barberId.toString(),
            dateKey: doc.dateKey,
            currentServing: doc.queueNumber,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_SERVICE_STARTED',
          entityType: 'Appointment',
          entityId: doc._id.toString(),
          before: { queueStatus: existing.queueStatus },
          after: { queueStatus: 'in_service', startedAt: now.toISOString() },
        },
        session
      );

      return doc;
    });

    triggerOutboxRelay();
    return updated;
  }

  /**
   * Action 4: Complete Service (Finishes active cut and frees chair)
   */
  async completeService(appointmentId: string, actor: AuthenticatedUser) {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }

    const updated = await unitOfWork.runInTransaction(async (session) => {
      const existing = await AppointmentModel.findById(appointmentId, null, { session });
      if (!existing) throw new NotFoundError('Appointment not found');

      await this.resolveBarberForAppointment(existing, actor);
      assertValidQueueTransition(existing.queueStatus, 'completed');
      assertValidBookingTransition(existing.bookingStatus, 'completed');

      const now = new Date();
      const doc = await AppointmentModel.findOneAndUpdate(
        {
          _id: existing._id,
          bookingStatus: 'confirmed',
          queueStatus: 'in_service',
        },
        {
          $set: {
            bookingStatus: 'completed',
            queueStatus: 'completed',
            completedAt: now,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!doc) {
        throw new ConflictError('Service is not currently in progress or was completed concurrently.');
      }

      const sessionDoc = await QueueSessionModel.findOneAndUpdate(
        {
          barberId: existing.barberId,
          dateKey: existing.dateKey,
          currentServing: existing.queueNumber,
          'entries.appointmentId': existing._id,
        },
        {
          $set: {
            currentServing: null,
            'entries.$.status': 'completed',
            'entries.$.completedAt': now,
          },
          $inc: {
            version: 1,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!sessionDoc) {
        throw new ConflictError('Queue session state changed concurrently; please retry.');
      }

      await outboxRepo.enqueue(
        {
          eventType: 'ServiceCompleted',
          aggregateType: 'Appointment',
          aggregateId: doc._id.toString(),
          payload: {
            appointmentId: doc._id.toString(),
            barberId: doc.barberId.toString(),
            clientId: doc.clientId.toString(),
            dateKey: doc.dateKey,
            queueNumber: doc.queueNumber,
            completedAt: now.toISOString(),
          },
        },
        session
      );

      await outboxRepo.enqueue(
        {
          eventType: 'QueueAdvanced',
          aggregateType: 'QueueSession',
          aggregateId: sessionDoc._id.toString(),
          payload: {
            barberId: doc.barberId.toString(),
            dateKey: doc.dateKey,
            currentServing: null,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_SERVICE_COMPLETED',
          entityType: 'Appointment',
          entityId: doc._id.toString(),
          before: { bookingStatus: existing.bookingStatus, queueStatus: existing.queueStatus },
          after: { bookingStatus: 'completed', queueStatus: 'completed', completedAt: now.toISOString() },
        },
        session
      );

      return doc;
    });

    triggerOutboxRelay();
    return updated;
  }

  /**
   * Action 5: Skip No-Show Client
   */
  async skipClient(appointmentId: string, actor: AuthenticatedUser) {
    if (!Types.ObjectId.isValid(appointmentId)) {
      throw new NotFoundError('Appointment not found');
    }

    const updated = await unitOfWork.runInTransaction(async (session) => {
      const existing = await AppointmentModel.findById(appointmentId, null, { session });
      if (!existing) throw new NotFoundError('Appointment not found');

      const barber = await this.resolveBarberForAppointment(existing, actor);
      assertValidQueueTransition(existing.queueStatus, 'skipped');
      assertValidBookingTransition(existing.bookingStatus, 'no_show');

      const sessionDoc = await QueueSessionModel.findOne(
        { barberId: existing.barberId, dateKey: existing.dateKey },
        null,
        { session }
      );
      if (!sessionDoc) throw new NotFoundError('Queue session not found');

      const entry = sessionDoc.entries.find((e) => e.appointmentId.equals(existing._id));
      if (!entry) throw new NotFoundError('Queue entry not found');

      const policy = getQueuePolicyStrategy(barber.capacityConfig.queuePolicy);
      const skipCheck = policy.canSkipAsNoShow(entry, barber.capacityConfig, new Date());
      if (!skipCheck.allowed) {
        throw new ConflictError(skipCheck.reason || 'Client cannot be skipped right now.');
      }

      const now = new Date();
      const doc = await AppointmentModel.findOneAndUpdate(
        {
          _id: existing._id,
          bookingStatus: 'confirmed',
          queueStatus: { $in: ['waiting', 'notified'] },
        },
        {
          $set: {
            bookingStatus: 'no_show',
            queueStatus: 'skipped',
            skippedAt: now,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!doc) {
        throw new ConflictError('Queue entry changed concurrently; please retry.');
      }

      await QueueSessionModel.updateOne(
        {
          _id: sessionDoc._id,
          'entries.appointmentId': doc._id,
        },
        {
          $set: {
            'entries.$.status': 'skipped',
            'entries.$.skippedAt': now,
          },
          $inc: {
            activeBookingsCount: sessionDoc.activeBookingsCount > 0 ? -1 : 0,
            version: 1,
          },
        },
        { session }
      );

      await outboxRepo.enqueue(
        {
          eventType: 'ClientSkipped',
          aggregateType: 'Appointment',
          aggregateId: doc._id.toString(),
          payload: {
            appointmentId: doc._id.toString(),
            barberId: doc.barberId.toString(),
            clientId: doc.clientId.toString(),
            dateKey: doc.dateKey,
            queueNumber: doc.queueNumber,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_CLIENT_SKIPPED',
          entityType: 'Appointment',
          entityId: doc._id.toString(),
          before: { bookingStatus: existing.bookingStatus, queueStatus: existing.queueStatus },
          after: { bookingStatus: 'no_show', queueStatus: 'skipped', skippedAt: now.toISOString() },
        },
        session
      );

      return doc;
    });

    triggerOutboxRelay();
    return updated;
  }

  /**
   * Action 7: Reset Daily Queue (Authorized Barber/Admin only, with active-service safeguard)
   */
  async resetDailyQueue(
    barberIdOrSlug: string,
    dateKeyRaw: string | undefined,
    options: { confirmReset: boolean; force?: boolean },
    actor: AuthenticatedUser
  ) {
    if (!options.confirmReset) {
      throw new BadRequestError('Reset confirmation flag (confirmReset: true) is required.');
    }

    const barber = await this.resolveAuthorizedBarber(barberIdOrSlug, actor);
    const dateKey = dateKeyRaw || formatDateKey(new Date());

    await unitOfWork.runInTransaction(async (session) => {
      const sessionDoc = await QueueSessionModel.findOne(
        { barberId: barber._id, dateKey },
        null,
        { session }
      );
      if (!sessionDoc) return;

      if (sessionDoc.currentServing !== null && sessionDoc.currentServing !== undefined && !options.force) {
        throw new ConflictError(
          `Cannot reset queue while Ticket #${sessionDoc.currentServing} is actively in service. Complete it or pass force: true.`,
          'ACTIVE_SERVICE_IN_PROGRESS'
        );
      }

      const now = new Date();
      await AppointmentModel.updateMany(
        {
          barberId: barber._id,
          dateKey,
          bookingStatus: 'confirmed',
        },
        {
          $set: {
            bookingStatus: 'cancelled',
            queueStatus: 'cancelled',
            cancelledAt: now,
            cancelReason: 'Daily queue reset by barber/admin',
          },
        },
        { session }
      );

      await QueueSessionModel.updateOne(
        { _id: sessionDoc._id },
        {
          $set: {
            currentServing: null,
            activeBookingsCount: 0,
            entries: [],
            status: 'open',
          },
          $inc: { version: 1 },
        },
        { session }
      );

      await outboxRepo.enqueue(
        {
          eventType: 'QueueReset',
          aggregateType: 'QueueSession',
          aggregateId: sessionDoc._id.toString(),
          payload: {
            barberId: barber._id.toString(),
            dateKey,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'QUEUE_DAILY_RESET',
          entityType: 'QueueSession',
          entityId: sessionDoc._id.toString(),
          before: {
            activeBookingsCount: sessionDoc.activeBookingsCount,
            currentServing: sessionDoc.currentServing,
          },
          after: { activeBookingsCount: 0, currentServing: null },
        },
        session
      );
    });

    triggerOutboxRelay();
    return this.getBarberDailyQueue(barber._id.toString(), dateKey, actor);
  }
}

export const queueService = new QueueService();
