import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ServiceDocument extends Document {
  _id: Types.ObjectId;
  barberId: Types.ObjectId;
  name: string;
  description: string;
  details: string;
  imageUrl: string;
  durationMinutes: number;
  price: number;
  rating: number;
  reviewsCount: number;
  productIds: Types.ObjectId[];
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const serviceSchema = new Schema<ServiceDocument>(
  {
    barberId: {
      type: Schema.Types.ObjectId,
      ref: 'Barber',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    details: {
      type: String,
      trim: true,
      default: '',
      maxlength: 800,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 360000,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 240,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 24,
      min: 0,
    },
    productIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

serviceSchema.index({ barberId: 1, isActive: 1, sortOrder: 1 });
serviceSchema.index({ barberId: 1, name: 1 }, { unique: true });

export const ServiceModel =
  (mongoose.models.Service as mongoose.Model<ServiceDocument>) ||
  mongoose.model<ServiceDocument>('Service', serviceSchema);
