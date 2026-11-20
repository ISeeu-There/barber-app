import { ClientSession, Types } from 'mongoose';
import { NotificationModel, NotificationType, NotificationDocument } from './notification.model.ts';
import { NotificationDTO, toNotificationDTO } from './notification.dto.ts';
import { NotificationProviderFactory } from '../../infrastructure/notifications/notificationProviders.ts';
import { UserModel } from '../users/user.model.ts';
import { NotFoundError, ForbiddenError } from '../../core/errors/AppError.ts';

export class NotificationService {
  async createInAppNotification(
    params: {
      recipientId: Types.ObjectId;
      appointmentId: Types.ObjectId;
      barberId?: Types.ObjectId;
      type: NotificationType;
      title: string;
      message: string;
      idempotencyKey?: string;
    },
    session?: ClientSession
  ): Promise<NotificationDocument> {
    if (params.idempotencyKey) {
      const existing = await NotificationModel.findOne(
        {
          appointmentId: params.appointmentId,
          type: params.type,
          channel: 'in_app',
          idempotencyKey: params.idempotencyKey,
        },
        null,
        { session }
      );
      if (existing) return existing;
    }

    const now = new Date();
    const [doc] = await NotificationModel.create(
      [
        {
          recipientId: params.recipientId,
          appointmentId: params.appointmentId,
          barberId: params.barberId,
          type: params.type,
          channel: 'in_app',
          title: params.title,
          message: params.message,
          deliveryStatus: 'sent',
          sentAt: now,
          ...(params.idempotencyKey ? { idempotencyKey: params.idempotencyKey } : {}),
        },
      ],
      { session }
    );

    return doc;
  }

  /**
   * Dispatches out-of-band Push notifications (Web Push / FCM) separately from SSE real-time state sync.
   * Updates Notification delivery records without failing the core queue mutation.
   */
  async dispatchPushNotificationAsync(params: {
    recipientId: string;
    appointmentId: string;
    barberId?: string;
    type: NotificationType;
    title: string;
    message: string;
    idempotencyKey?: string;
  }): Promise<void> {
    try {
      const user = await UserModel.findById(params.recipientId).select('pushSubscriptions').lean();
      if (!user || !user.pushSubscriptions || user.pushSubscriptions.length === 0) {
        return;
      }

      const provider = NotificationProviderFactory.getProvider('web_push');
      const result = await provider.send({
        recipientId: params.recipientId,
        appointmentId: params.appointmentId,
        title: params.title,
        message: params.message,
        pushSubscriptions: user.pushSubscriptions,
        data: {
          appointmentId: params.appointmentId,
          barberId: params.barberId,
          type: params.type,
        },
      });

      await NotificationModel.create({
        recipientId: new Types.ObjectId(params.recipientId),
        appointmentId: new Types.ObjectId(params.appointmentId),
        ...(params.barberId ? { barberId: new Types.ObjectId(params.barberId) } : {}),
        type: params.type,
        channel: 'web_push',
        title: params.title,
        message: params.message,
        deliveryStatus: result.delivered ? 'sent' : 'failed',
        sentAt: result.delivered ? new Date() : undefined,
        failureReason: result.error,
        idempotencyKey: params.idempotencyKey ? `push:${params.idempotencyKey}` : undefined,
      }).catch(() => undefined);
    } catch (err) {
      console.error('[NotificationService] Push dispatch error:', err);
    }
  }

  async listForUser(userId: string, page = 1, limit = 20): Promise<{ items: NotificationDTO[]; total: number }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(50, Math.max(1, limit));
    const filter = { recipientId: new Types.ObjectId(userId) };

    const [docs, total] = await Promise.all([
      NotificationModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      NotificationModel.countDocuments(filter),
    ]);

    return {
      items: docs.map(toNotificationDTO),
      total,
    };
  }

  async markAsRead(notificationId: string, userId: string): Promise<NotificationDTO> {
    if (!Types.ObjectId.isValid(notificationId)) {
      throw new NotFoundError('Notification not found');
    }
    const doc = await NotificationModel.findById(notificationId);
    if (!doc) throw new NotFoundError('Notification not found');
    if (doc.recipientId.toString() !== userId) {
      throw new ForbiddenError('Cannot access another user notification');
    }

    if (!doc.readAt) {
      doc.readAt = new Date();
      await doc.save();
    }
    return toNotificationDTO(doc);
  }
}

export const notificationService = new NotificationService();
