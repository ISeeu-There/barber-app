import mongoose, { Schema, Document, Types } from 'mongoose';

export type NotificationType = 'turn_approaching' | 'service_started' | 'booking_confirmed' | 'booking_cancelled';
export type NotificationChannel = 'in_app' | 'web_push' | 'fcm';
export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed';

export interface NotificationDocument extends Document {
  _id: Types.ObjectId;
  recipientId: Types.ObjectId;
  appointmentId: Types.ObjectId;
  barberId?: Types.ObjectId;
  type: NotificationType;
  channel: NotificationChannel;
  title: string;
  message: string;
  deliveryStatus: NotificationDeliveryStatus;
  idempotencyKey?: string;
  failureReason?: string;
  readAt?: Date;
  sentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<NotificationDocument>(
  {
    recipientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    appointmentId: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      index: true,
    },
    barberId: {
      type: Schema.Types.ObjectId,
      ref: 'Barber',
    },
    type: {
      type: String,
      enum: ['turn_approaching', 'service_started', 'booking_confirmed', 'booking_cancelled'],
      required: true,
    },
    channel: {
      type: String,
      enum: ['in_app', 'web_push', 'fcm'],
      default: 'in_app',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending',
      required: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    failureReason: {
      type: String,
      trim: true,
    },
    readAt: { type: Date },
    sentAt: { type: Date },
  },
  {
    timestamps: true,
    strict: true,
  }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index(
  { appointmentId: 1, type: 1, channel: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $exists: true, $type: 'string' } },
  }
);

export const NotificationModel =
  (mongoose.models.Notification as mongoose.Model<NotificationDocument>) ||
  mongoose.model<NotificationDocument>('Notification', notificationSchema);
