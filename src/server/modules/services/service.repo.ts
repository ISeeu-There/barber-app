import { ClientSession, Types } from 'mongoose';
import { ServiceModel, ServiceDocument } from './service.model.ts';

export class ServiceRepository {
  async findByBarberId(barberId: string, activeOnly = true): Promise<ServiceDocument[]> {
    if (!Types.ObjectId.isValid(barberId)) return [];
    const query: Record<string, unknown> = { barberId: new Types.ObjectId(barberId) };
    if (activeOnly) query.isActive = true;
    return ServiceModel.find(query).sort({ sortOrder: 1, name: 1 });
  }

  async findAllActive(): Promise<ServiceDocument[]> {
    return ServiceModel.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  }

  async findById(serviceId: string, session?: ClientSession): Promise<ServiceDocument | null> {
    if (!Types.ObjectId.isValid(serviceId)) return null;
    return ServiceModel.findById(serviceId, null, { session });
  }

  async create(
    data: {
      barberId: Types.ObjectId;
      name: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes: number;
      price: number;
      rating?: number;
      reviewsCount?: number;
      productIds?: Types.ObjectId[];
      sortOrder?: number;
    },
    session?: ClientSession
  ): Promise<ServiceDocument> {
    const [doc] = await ServiceModel.create([data], { session });
    return doc;
  }

  async updateById(
    serviceId: string,
    updates: Partial<{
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
    }>,
    session?: ClientSession
  ): Promise<ServiceDocument | null> {
    if (!Types.ObjectId.isValid(serviceId)) return null;
    return ServiceModel.findByIdAndUpdate(
      serviceId,
      { $set: updates },
      { returnDocument: 'after', session }
    );
  }

  async deleteById(serviceId: string, session?: ClientSession): Promise<ServiceDocument | null> {
    if (!Types.ObjectId.isValid(serviceId)) return null;
    return ServiceModel.findByIdAndDelete(serviceId, { session });
  }
}

export const serviceRepo = new ServiceRepository();
