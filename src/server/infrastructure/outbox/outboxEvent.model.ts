import mongoose, { Schema, Document, Types } from 'mongoose';

export type OutboxStatus = 'pending' | 'published' | 'failed';

export interface OutboxEventDocument extends Document {
  _id: Types.ObjectId;
  eventId: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: Date;
  publishedAt?: Date;
  lastError?: string;
  createdAt: Date;
  updatedAt: Date;
}

const outboxEventSchema = new Schema<OutboxEventDocument>(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    aggregateType: {
      type: String,
      required: true,
      trim: true,
    },
    aggregateId: {
      type: String,
      required: true,
      trim: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'published', 'failed'],
      default: 'pending',
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    nextAttemptAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    publishedAt: { type: Date },
    lastError: { type: String },
  },
  {
    timestamps: true,
    strict: true,
  }
);

outboxEventSchema.index({ status: 1, nextAttemptAt: 1, createdAt: 1 });

export const OutboxEventModel =
  (mongoose.models.OutboxEvent as mongoose.Model<OutboxEventDocument>) ||
  mongoose.model<OutboxEventDocument>('OutboxEvent', outboxEventSchema);
