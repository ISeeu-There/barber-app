import mongoose, { Schema, Document, Types } from 'mongoose';

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type CheckInStatus = 'not_checked_in' | 'checked_in';
export type QueueStatus = 'waiting' | 'notified' | 'in_service' | 'completed' | 'skipped' | 'cancelled';

export interface ServiceSnapshot {
  serviceId: Types.ObjectId;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
}

export interface ProductSupplementSnapshot {
  productId: Types.ObjectId;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
}

export interface AppointmentDocument extends Document {
  _id: Types.ObjectId;
  barberId: Types.ObjectId;
  clientId: Types.ObjectId;
  dateKey: string; // YYYY-MM-DD (no time slots)
  queueNumber: number;
  serviceId: Types.ObjectId;
  serviceSnapshot: ServiceSnapshot;
  productSupplements: ProductSupplementSnapshot[];
  totalPrice: number;
  bookingStatus: BookingStatus;
  checkInStatus: CheckInStatus;
  queueStatus: QueueStatus;
  notifiedAt?: Date;
  checkedInAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  skippedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSnapshotSchema = new Schema<ServiceSnapshot>(
  {
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    durationMinutes: { type: Number, required: true, min: 5 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const productSupplementSnapshotSchema = new Schema<ProductSupplementSnapshot>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const appointmentSchema = new Schema<AppointmentDocument>(
  {
    barberId: {
      type: Schema.Types.ObjectId,
      ref: 'Barber',
      required: true,
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    queueNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    serviceSnapshot: {
      type: serviceSnapshotSchema,
      required: true,
    },
    productSupplements: {
      type: [productSupplementSnapshotSchema],
      default: [],
    },
    totalPrice: {
      type: Number,
      required: false,
      min: 0,
    },
    bookingStatus: {
      type: String,
      enum: ['confirmed', 'cancelled', 'completed', 'no_show'],
      default: 'confirmed',
      required: true,
    },
    checkInStatus: {
      type: String,
      enum: ['not_checked_in', 'checked_in'],
      default: 'not_checked_in',
      required: true,
    },
    queueStatus: {
      type: String,
      enum: ['waiting', 'notified', 'in_service', 'completed', 'skipped', 'cancelled'],
      default: 'waiting',
      required: true,
    },
    notifiedAt: { type: Date },
    checkedInAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },
    skippedAt: { type: Date },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, maxlength: 300 },
    idempotencyKey: { type: String, trim: true, maxlength: 128 },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Prevent duplicate queue numbers per barber per day (unless cancelled/reissued cleanly via monotonic ticket counter)
appointmentSchema.index({ barberId: 1, dateKey: 1, queueNumber: 1 }, { unique: true });

// Idempotent booking creation per client
appointmentSchema.index(
  { clientId: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $exists: true, $type: 'string' } },
  }
);

// Fast Back-Office daily list queries & client history
appointmentSchema.index({ barberId: 1, dateKey: 1, bookingStatus: 1, queueNumber: 1 });
appointmentSchema.index({ clientId: 1, dateKey: -1, createdAt: -1 });

// Prevent two simultaneous active in_service appointments for the same barber on the same day
appointmentSchema.index(
  { barberId: 1, dateKey: 1, queueStatus: 1 },
  {
    unique: true,
    partialFilterExpression: { queueStatus: 'in_service' },
  }
);

export const AppointmentModel =
  (mongoose.models.Appointment as mongoose.Model<AppointmentDocument>) ||
  mongoose.model<AppointmentDocument>('Appointment', appointmentSchema);
