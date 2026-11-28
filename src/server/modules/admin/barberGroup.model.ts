import mongoose, { Schema, Document, Types } from 'mongoose';

export interface BarberGroupDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  description: string;
  wilayaCode: string;
  wilayaName: string;
  baladia: string;
  barberIds: Types.ObjectId[];
  isActive: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const barberGroupSchema = new Schema<BarberGroupDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    wilayaCode: {
      type: String,
      required: true,
      trim: true,
      default: '16',
      maxlength: 4,
    },
    wilayaName: {
      type: String,
      required: true,
      trim: true,
      default: 'Alger',
      maxlength: 80,
    },
    baladia: {
      type: String,
      required: true,
      trim: true,
      default: 'Alger Centre',
      maxlength: 100,
    },
    barberIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Barber' }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

barberGroupSchema.index({ wilayaCode: 1, baladia: 1, isActive: 1 });

export const BarberGroupModel =
  (mongoose.models.BarberGroup as mongoose.Model<BarberGroupDocument>) ||
  mongoose.model<BarberGroupDocument>('BarberGroup', barberGroupSchema);
