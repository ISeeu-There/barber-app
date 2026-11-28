import { ClientSession, Types } from 'mongoose';
import { ProductModel, ProductDocument } from './product.model.ts';

export class ProductRepository {
  async findByBarberId(barberId: string, activeOnly = true): Promise<ProductDocument[]> {
    if (!Types.ObjectId.isValid(barberId)) return [];
    const query: Record<string, unknown> = { barberId: new Types.ObjectId(barberId) };
    if (activeOnly) query.isActive = true;
    return ProductModel.find(query).sort({ sortOrder: 1, name: 1 });
  }

  async findAllActive(): Promise<ProductDocument[]> {
    return ProductModel.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  }

  async findById(productId: string, session?: ClientSession): Promise<ProductDocument | null> {
    if (!Types.ObjectId.isValid(productId)) return null;
    return ProductModel.findById(productId, null, { session });
  }

  async create(
    data: {
      barberId: Types.ObjectId;
      name: string;
      description?: string;
      price: number;
      imageUrl?: string;
      sortOrder?: number;
    },
    session?: ClientSession
  ): Promise<ProductDocument> {
    const [doc] = await ProductModel.create([data], { session });
    return doc;
  }

  async updateById(
    productId: string,
    updates: Partial<{
      name: string;
      description: string;
      price: number;
      imageUrl: string;
      isActive: boolean;
      sortOrder: number;
    }>,
    session?: ClientSession
  ): Promise<ProductDocument | null> {
    if (!Types.ObjectId.isValid(productId)) return null;
    return ProductModel.findByIdAndUpdate(
      productId,
      { $set: updates },
      { returnDocument: 'after', session }
    );
  }

  async deleteById(productId: string, session?: ClientSession): Promise<ProductDocument | null> {
    if (!Types.ObjectId.isValid(productId)) return null;
    return ProductModel.findByIdAndDelete(productId, { session });
  }
}

export const productRepo = new ProductRepository();
