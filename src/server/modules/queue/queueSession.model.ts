import mongoose, { Schema, Document, Types } from 'mongoose';
import { CheckInStatus, QueueStatus } from '../appointments/appointment.model.ts';

export type QueueSessionStatus = 'open' | 'paused' | 'closed';

export interface QueueEntrySubdoc {
  appointmentId: Types.ObjectId;
  clientId: Types.ObjectId;
  clientName: string;
  serviceName: string;
  durationMinutes: number;
  queueNumber: number;
  status: QueueStatus;
  checkInStatus: CheckInStatus;
  notifiedAt?: Date;
  checkedInAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  skippedAt?: Date;
  cancelledAt?: Date;
  bookingCreatedAt: Date;
}

export interface QueueSessionDocument extends Document {
  _id: Types.ObjectId;
  barberId: Types.ObjectId;
  dateKey: string;
  lastIssuedTicket: number;
  activeBookingsCount: number;
  currentServing?: number | null;
  status: QueueSessionStatus;
  entries: QueueEntrySubdoc[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const queueEntrySchema = new Schema<QueueEntrySubdoc>(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: 'Appointment', required: true },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientName: { type: String, required: true, trim: true },
    serviceName: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true, min: 5, default: 30 },
    queueNumber: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'in_service', 'completed', 'skipped', 'cancelled'],
      default: 'waiting',
      required: true,
    },
    checkInStatus: {
      type: String,
      enum: ['not_checked_in', 'checked_in'],
      default: 'not_checked_in',
      required: true,
    },
    notifiedAt: { type: Date },
    checkedInAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    skippedAt: { type: Date },
    cancelledAt: { type: Date },
    bookingCreatedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false }
);

const queueSessionSchema = new Schema<QueueSessionDocument>(
  {
    barberId: {
      type: Schema.Types.ObjectId,
      ref: 'Barber',
      required: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    lastIssuedTicket: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    activeBookingsCount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    currentServing: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['open', 'paused', 'closed'],
      default: 'open',
      required: true,
    },
    entries: {
      type: [queueEntrySchema],
      default: [],
    },
    version: {
      type: Number,
      required: true,
      default: 1,
    },
  },
  {
    timestamps: true,
    strict: true,
    optimisticConcurrency: true,
  }
);

// Exactly one queue session per barber per day
queueSessionSchema.index({ barberId: 1, dateKey: 1 }, { unique: true });

// Ensure duplicate appointment entries cannot exist within a session
queueSessionSchema.index(
  { barberId: 1, dateKey: 1, 'entries.appointmentId': 1 },
  {
    unique: true,
    partialFilterExpression: { 'entries.0': { $exists: true } },
  }
);

export const QueueSessionModel =
  (mongoose.models.QueueSession as mongoose.Model<QueueSessionDocument>) ||
  mongoose.model<QueueSessionDocument>('QueueSession', queueSessionSchema);
