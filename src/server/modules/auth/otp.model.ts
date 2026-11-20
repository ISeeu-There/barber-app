import mongoose, { Schema, Document, Types } from 'mongoose';

export type OtpPurpose = 'register' | 'reset_password';

export interface OtpCodeDocument extends Document {
  _id: Types.ObjectId;
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  consumedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const otpCodeSchema = new Schema<OtpCodeDocument>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['register', 'reset_password'],
      default: 'register',
      required: true,
    },
    codeHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
      min: 1,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    consumedAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// MongoDB TTL index: automatically removes expired OTP records
otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
otpCodeSchema.index({ email: 1, purpose: 1, createdAt: -1 });

export const OtpCodeModel =
  (mongoose.models.OtpCode as mongoose.Model<OtpCodeDocument>) ||
  mongoose.model<OtpCodeDocument>('OtpCode', otpCodeSchema);
