import { Types } from 'mongoose';
import { unitOfWork } from '../../core/database/unitOfWork.ts';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../core/errors/AppError.ts';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { getDayKeyFromDateKey, isPastDateKey } from '../../core/utils/dateKey.ts';
import { outboxRepo } from '../../infrastructure/outbox/outbox.repo.ts';
import { triggerOutboxRelay } from '../../infrastructure/outbox/outboxRelay.ts';
import { auditService } from '../admin/audit.service.ts';
import { BarberModel } from '../barbers/barber.model.ts';
import { barberRepo } from '../barbers/barber.repo.ts';
import { QueueSessionModel } from '../queue/queueSession.model.ts';
import { ServiceModel } from '../services/service.model.ts';
import { ProductModel } from '../products/product.model.ts';
import { UserModel } from '../users/user.model.ts';
import {
  AppointmentBarberSummaryDTO,
  AppointmentClientSummaryDTO,
  AppointmentDTO,
  toAppointmentDTO,
} from './appointment.dto.ts';
import {
  AppointmentDocument,
  BookingStatus,
  ProductSupplementSnapshot,
} from './appointment.model.ts';
import { appointmentRepo, AppointmentRepository } from './appointment.repo.ts';
import { assertValidBookingTransition } from './appointment.stateMachine.ts';

export class AppointmentService {
  constructor(private readonly repo: AppointmentRepository) {}

  private async hydrateAppointments(docs: AppointmentDocument[]): Promise<AppointmentDTO[]> {
    if (docs.length === 0) return [];

    const barberIds = Array.from(new Set(docs.map((d) => d.barberId.toString())));
    const clientIds = Array.from(new Set(docs.map((d) => d.clientId.toString())));

    const [barbers, clients] = await Promise.all([
      BarberModel.find({ _id: { $in: barberIds } }).lean(),
      UserModel.find({ _id: { $in: clientIds } }).select('name email phone').lean(),
    ]);

    const barberMap = new Map<string, AppointmentBarberSummaryDTO>(
      barbers.map((b) => [
        b._id.toString(),
        {
          id: b._id.toString(),
          slug: b.slug,
          name: b.name,
          role: b.roleTitle,
          chairNumber: b.chairNumber,
          avatar: b.avatar,
          rating: b.rating,
        },
      ])
    );

    const clientMap = new Map<string, AppointmentClientSummaryDTO>(
      clients.map((c) => [
        c._id.toString(),
        {
          id: c._id.toString(),
          name: c.name,
          email: c.email,
          phone: c.phone || '',
        },
      ])
    );

    return docs.map((d) =>
      toAppointmentDTO(
        d,
        barberMap.get(d.barberId.toString()),
        clientMap.get(d.clientId.toString())
      )
    );
  }

  async createDailyBooking(
    input: {
      barberId: string;
      serviceId: string;
      productIds?: string[];
      dateKey: string;
      idempotencyKey?: string;
    },
    actor: AuthenticatedUser
  ): Promise<{ appointment: AppointmentDTO; idempotentReplay: boolean }> {
    if (actor.role === 'admin') {
      throw new ForbiddenError('Admin role can only create barbers and barber groups.');
    }
    if (actor.role === 'barber') {
      throw new ForbiddenError(
        'Barbers cannot book client appointments. Use the Barber Back-Office to manage your queue.'
      );
    }
    if (actor.role !== 'client') {
      throw new ForbiddenError('Only client accounts can create bookings.');
    }
    if (isPastDateKey(input.dateKey)) {
      throw new BadRequestError('Cannot book appointments in the past.', 'PAST_DATE_NOT_ALLOWED');
    }

    const result = await unitOfWork.runInTransaction(async (session) => {
      if (input.idempotencyKey) {
        const existing = await this.repo.findByIdempotencyKey(
          actor.userId,
          input.idempotencyKey,
          session
        );
        if (existing) {
          return { doc: existing, replay: true };
        }
      }

      const barber = await barberRepo.findByIdOrSlug(input.barberId, session);
      if (!barber || !barber.isActive) {
        throw new NotFoundError('Selected barber not found or inactive');
      }

      if (!Types.ObjectId.isValid(input.serviceId)) {
        throw new BadRequestError('Invalid service identifier');
      }
      const service = await ServiceModel.findById(input.serviceId, null, { session });
      if (!service || !service.isActive || !service.barberId.equals(barber._id)) {
        throw new BadRequestError('Selected service is not offered by this barber');
      }

      const uniqueProductIds = Array.from(new Set((input.productIds || []).filter(Boolean)));
      const productSupplements: ProductSupplementSnapshot[] = [];
      if (uniqueProductIds.length > 0) {
        for (const pid of uniqueProductIds) {
          if (!Types.ObjectId.isValid(pid)) {
            throw new BadRequestError('Invalid supplement product identifier');
          }
        }
        const prodDocs = await ProductModel.find(
          {
            _id: { $in: uniqueProductIds.map((id) => new Types.ObjectId(id)) },
            barberId: barber._id,
            isActive: true,
          },
          null,
          { session }
        );
        if (prodDocs.length !== uniqueProductIds.length) {
          throw new BadRequestError(
            'One or more selected supplement products do not belong to this barber'
          );
        }
        for (const prod of prodDocs) {
          productSupplements.push({
            productId: prod._id,
            name: prod.name,
            description: prod.description || '',
            price: prod.price,
            imageUrl: prod.imageUrl || '',
          });
        }
      }

      const totalPrice =
        service.price + productSupplements.reduce((sum, item) => sum + item.price, 0);

      const dayOfWeek = getDayKeyFromDateKey(input.dateKey);
      const workingDay = barber.workingDays.find((w) => w.dayKey === dayOfWeek);
      const override = barber.dateOverrides.find((o) => o.dateKey === input.dateKey);

      if (override?.isClosed) {
        throw new ConflictError(
          override.reason || `${barber.name} is unavailable on ${input.dateKey}.`,
          'BARBER_UNAVAILABLE'
        );
      }

      if (workingDay && !workingDay.enabled) {
        throw new ConflictError(
          `${barber.name} does not work on ${workingDay.name}s.`,
          'BARBER_OFF_DAY'
        );
      }

      const maxCapacity =
        override?.maxClientsOverride !== undefined
          ? override.maxClientsOverride
          : barber.capacityConfig.maxClientsPerDay;

      if (maxCapacity <= 0) {
        throw new ConflictError('Daily capacity is closed for this date.', 'CAPACITY_FULL');
      }

      const reservedSession = await this.repo.reserveCapacityAndAllocateTicket(
        {
          barberId: barber._id,
          dateKey: input.dateKey,
          maxCapacity,
          autoCloseWhenFull: barber.capacityConfig.autoCloseWhenFull,
        },
        session
      );

      if (!reservedSession) {
        const currentSession = await QueueSessionModel.findOne(
          { barberId: barber._id, dateKey: input.dateKey },
          null,
          { session }
        );
        if (currentSession?.status === 'closed') {
          throw new ConflictError('The barber has closed bookings for this date.', 'QUEUE_CLOSED');
        }
        throw new ConflictError(
          `Daily capacity of ${maxCapacity} clients has been reached for ${input.dateKey}.`,
          'CAPACITY_FULL'
        );
      }

      const queueNumber = reservedSession.lastIssuedTicket;

      const appointment = await this.repo.createAppointment(
        {
          barberId: barber._id,
          clientId: new Types.ObjectId(actor.userId),
          dateKey: input.dateKey,
          queueNumber,
          serviceId: service._id,
          serviceSnapshot: {
            serviceId: service._id,
            name: service.name,
            description: service.description,
            durationMinutes: service.durationMinutes,
            price: service.price,
          },
          productSupplements,
          totalPrice,
          ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
        },
        session
      );

      await QueueSessionModel.updateOne(
        { _id: reservedSession._id },
        {
          $push: {
            entries: {
              appointmentId: appointment._id,
              clientId: appointment.clientId,
              clientName: actor.name,
              serviceName: service.name,
              durationMinutes: service.durationMinutes,
              queueNumber,
              status: 'waiting',
              checkInStatus: 'not_checked_in',
              bookingCreatedAt: appointment.createdAt,
            },
          },
        },
        { session }
      );

      await outboxRepo.enqueue(
        {
          eventType: 'BookingCreated',
          aggregateType: 'Appointment',
          aggregateId: appointment._id.toString(),
          payload: {
            appointmentId: appointment._id.toString(),
            barberId: barber._id.toString(),
            clientId: actor.userId,
            dateKey: input.dateKey,
            queueNumber,
            serviceName: service.name,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'BOOKING_CREATED',
          entityType: 'Appointment',
          entityId: appointment._id.toString(),
          after: {
            barberId: barber._id.toString(),
            dateKey: input.dateKey,
            queueNumber,
            bookingStatus: 'confirmed',
          },
        },
        session
      );

      return { doc: appointment, replay: false };
    });

    if (!result.replay) {
      triggerOutboxRelay();
    }

    const [dto] = await this.hydrateAppointments([result.doc]);
    return { appointment: dto, idempotentReplay: result.replay };
  }

  async getMyAppointments(
    actor: AuthenticatedUser,
    options?: { status?: BookingStatus; page?: number; limit?: number }
  ): Promise<{ items: AppointmentDTO[]; total: number; page: number; limit: number }> {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;
    if (actor.role !== 'client') {
      return { items: [], total: 0, page, limit };
    }
    const { items, total } = await this.repo.findByClientId(actor.userId, {
      status: options?.status,
      page,
      limit,
    });
    const hydrated = await this.hydrateAppointments(items);
    return { items: hydrated, total, page, limit };
  }

  async getAppointmentById(appointmentId: string, actor: AuthenticatedUser): Promise<AppointmentDTO> {
    const doc = await this.repo.findById(appointmentId);
    if (!doc) throw new NotFoundError('Appointment not found');

    if (actor.role === 'admin') {
      throw new ForbiddenError('Admin role can only manage sessions for barbers and their users.');
    }
    if (actor.role === 'client' && doc.clientId.toString() !== actor.userId) {
      throw new ForbiddenError('You do not have permission to view this appointment.');
    }

    if (actor.role === 'barber') {
      const barber = await barberRepo.findByUserId(actor.userId);
      if (!barber || !barber._id.equals(doc.barberId)) {
        throw new ForbiddenError('You can only view appointments assigned to your chair.');
      }
    }

    const [dto] = await this.hydrateAppointments([doc]);
    return dto;
  }

  async getBarberAppointments(
    barberIdOrSlug: string,
    query: {
      dateKey?: string;
      bookingStatus?: BookingStatus;
      search?: string;
      page?: number;
      limit?: number;
    },
    actor: AuthenticatedUser
  ): Promise<{ items: AppointmentDTO[]; total: number; page: number; limit: number }> {
    const barber = await barberRepo.findByIdOrSlug(barberIdOrSlug);
    if (!barber) throw new NotFoundError('Barber not found');

    if (actor.role === 'barber' && barber.userId.toString() !== actor.userId) {
      throw new ForbiddenError('You can only access appointments for your own chair.');
    }

    let searchClientIds: Types.ObjectId[] | undefined;
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      const matchedUsers = await UserModel.find({
        $or: [{ name: regex }, { phone: regex }, { email: regex }],
      })
        .select('_id')
        .lean();
      searchClientIds = matchedUsers.map((u) => u._id);
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 30;
    const { items, total } = await this.repo.findByBarberAndDate(barber._id.toString(), {
      dateKey: query.dateKey,
      bookingStatus: query.bookingStatus,
      searchText: query.search,
      searchClientIds,
      page,
      limit,
    });

    const hydrated = await this.hydrateAppointments(items);
    return { items: hydrated, total, page, limit };
  }

  async cancelAppointment(
    appointmentId: string,
    actor: AuthenticatedUser,
    reason = 'Cancelled'
  ): Promise<AppointmentDTO> {
    const updatedDoc = await unitOfWork.runInTransaction(async (session) => {
      const existing = await this.repo.findById(appointmentId, session);
      if (!existing) throw new NotFoundError('Appointment not found');

      if (actor.role === 'admin') {
        throw new ForbiddenError('Admin role can only manage sessions for barbers and their users.');
      }
      if (actor.role === 'client' && existing.clientId.toString() !== actor.userId) {
        throw new ForbiddenError('You can only cancel your own appointments.');
      }

      if (actor.role === 'barber') {
        const barber = await barberRepo.findByUserId(actor.userId);
        if (!barber || !barber._id.equals(existing.barberId)) {
          throw new ForbiddenError('You can only cancel appointments on your own chair.');
        }
      }

      assertValidBookingTransition(existing.bookingStatus, 'cancelled');

      const now = new Date();
      const { AppointmentModel } = await import('./appointment.model.ts');
      const updated = await AppointmentModel.findOneAndUpdate(
        {
          _id: existing._id,
          bookingStatus: existing.bookingStatus,
        },
        {
          $set: {
            bookingStatus: 'cancelled',
            queueStatus: 'cancelled',
            cancelledAt: now,
            cancelReason: reason,
          },
        },
        { returnDocument: 'after', session }
      );

      if (!updated) {
        throw new ConflictError('Appointment status changed concurrently; please retry.');
      }

      const sessionDoc = await QueueSessionModel.findOne(
        { barberId: existing.barberId, dateKey: existing.dateKey },
        null,
        { session }
      );

      if (sessionDoc) {
        const setFields: Record<string, unknown> = {
          'entries.$.status': 'cancelled',
          'entries.$.cancelledAt': now,
        };
        if (sessionDoc.currentServing === existing.queueNumber) {
          setFields.currentServing = null;
        }

        await QueueSessionModel.updateOne(
          {
            _id: sessionDoc._id,
            'entries.appointmentId': existing._id,
            'entries.status': { $ne: 'cancelled' },
          },
          {
            $set: setFields,
            $inc: {
              activeBookingsCount: sessionDoc.activeBookingsCount > 0 ? -1 : 0,
              version: 1,
            },
          },
          { session }
        );
      }

      await outboxRepo.enqueue(
        {
          eventType: 'BookingCancelled',
          aggregateType: 'Appointment',
          aggregateId: updated._id.toString(),
          payload: {
            appointmentId: updated._id.toString(),
            barberId: updated.barberId.toString(),
            clientId: updated.clientId.toString(),
            dateKey: updated.dateKey,
            queueNumber: updated.queueNumber,
            reason,
          },
        },
        session
      );

      await auditService.record(
        {
          actorId: actor.userId,
          actorRole: actor.role,
          action: 'BOOKING_CANCELLED',
          entityType: 'Appointment',
          entityId: updated._id.toString(),
          before: {
            bookingStatus: existing.bookingStatus,
            queueStatus: existing.queueStatus,
          },
          after: {
            bookingStatus: 'cancelled',
            queueStatus: 'cancelled',
            cancelReason: reason,
          },
        },
        session
      );

      return updated;
    });

    triggerOutboxRelay();
    const [dto] = await this.hydrateAppointments([updatedDoc]);
    return dto;
  }
}

export const appointmentService = new AppointmentService(appointmentRepo);
