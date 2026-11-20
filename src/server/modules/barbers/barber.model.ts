import mongoose, { Schema, Document, Types } from 'mongoose';
import { DayKey } from '../../core/utils/dateKey.ts';

export type QueuePolicyType = 'hybrid' | 'fifo' | 'checked_in_first';

export interface WorkingDayEntry {
  dayKey: DayKey;
  name: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

export interface CapacityConfig {
  maxClientsPerDay: number;
  autoCloseWhenFull: boolean;
  allowWalkIns: boolean;
  queuePolicy: QueuePolicyType;
  noShowGraceMinutes: number;
}

export interface DateOverrideEntry {
  dateKey: string;
  isClosed: boolean;
  maxClientsOverride?: number;
  reason?: string;
}

export interface BarberDocument extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  slug: string;
  name: string;
  roleTitle: string;
  chairNumber: number;
  rating: number;
  reviewsCount: number;
  avatar: string;
  specialties: string[];
  experience: string;
  bio: string;
  workingDays: WorkingDayEntry[];
  capacityConfig: CapacityConfig;
  dateOverrides: DateOverrideEntry[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const workingDaySchema = new Schema<WorkingDayEntry>(
  {
    dayKey: {
      type: String,
      enum: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      required: true,
    },
    name: { type: String, required: true, trim: true },
    enabled: { type: Boolean, required: true, default: true },
    startTime: { type: String, required: true, default: '09:00' },
    endTime: { type: String, required: true, default: '19:00' },
  },
  { _id: false }
);

const capacityConfigSchema = new Schema<CapacityConfig>(
  {
    maxClientsPerDay: { type: Number, required: true, min: 1, max: 100, default: 15 },
    autoCloseWhenFull: { type: Boolean, required: true, default: true },
    allowWalkIns: { type: Boolean, required: true, default: true },
    queuePolicy: {
      type: String,
      enum: ['hybrid', 'fifo', 'checked_in_first'],
      required: true,
      default: 'hybrid',
    },
    noShowGraceMinutes: { type: Number, required: true, min: 1, max: 120, default: 15 },
  },
  { _id: false }
);

const dateOverrideSchema = new Schema<DateOverrideEntry>(
  {
    dateKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    isClosed: { type: Boolean, required: true, default: false },
    maxClientsOverride: { type: Number, min: 0, max: 100 },
    reason: { type: String, trim: true, maxlength: 200 },
  },
  { _id: false }
);

const barberSchema = new Schema<BarberDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    roleTitle: {
      type: String,
      required: true,
      trim: true,
      default: 'Barber',
    },
    chairNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    avatar: {
      type: String,
      default: '',
    },
    specialties: {
      type: [String],
      default: [],
    },
    experience: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
    },
    workingDays: {
      type: [workingDaySchema],
      default: [],
    },
    capacityConfig: {
      type: capacityConfigSchema,
      required: true,
      default: () => ({
        maxClientsPerDay: 15,
        autoCloseWhenFull: true,
        allowWalkIns: true,
        queuePolicy: 'hybrid',
        noShowGraceMinutes: 15,
      }),
    },
    dateOverrides: {
      type: [dateOverrideSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

export const BarberModel =
  (mongoose.models.Barber as mongoose.Model<BarberDocument>) ||
  mongoose.model<BarberDocument>('Barber', barberSchema);
