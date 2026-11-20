import mongoose, { Schema, Document, Types } from 'mongoose';

export interface BarberGroupDocument extends Document {
  _id: Types.ObjectId;
  name: string;
  description: string;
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

export const BarberGroupModel =
  (mongoose.models.BarberGroup as mongoose.Model<BarberGroupDocument>) ||
  mongoose.model<BarberGroupDocument>('BarberGroup', barberGroupSchema);
