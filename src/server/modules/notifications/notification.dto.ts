import {
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationDocument,
  NotificationType,
} from './notification.model.ts';

export interface NotificationDTO {
  id: string;
  recipientId: string;
  appointmentId: string;
  barberId?: string;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  deliveryStatus: NotificationDeliveryStatus;
  readAt?: string;
  sentAt?: string;
  createdAt: string;
}

export function toNotificationDTO(doc: NotificationDocument): NotificationDTO {
  return {
    id: doc._id.toString(),
    recipientId: doc.recipientId.toString(),
    appointmentId: doc.appointmentId.toString(),
    barberId: doc.barberId?.toString(),
    type: doc.type,
    channel: doc.channel,
    title: doc.title,
    message: doc.message,
    deliveryStatus: doc.deliveryStatus,
    readAt: doc.readAt?.toISOString(),
    sentAt: doc.sentAt?.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}
