import { ServiceDocument } from './service.model.ts';

export interface ServiceDTO {
  id: string;
  barberId: string;
  name: string;
  description: string;
  details: string;
  imageUrl: string;
  durationMinutes: number;
  price: number;
  rating: number;
  reviewsCount: number;
  productIds: string[];
  isActive: boolean;
  sortOrder: number;
}

export function toServiceDTO(doc: ServiceDocument): ServiceDTO {
  return {
    id: doc._id.toString(),
    barberId: doc.barberId.toString(),
    name: doc.name,
    description: doc.description,
    details: doc.details || '',
    imageUrl: doc.imageUrl || '',
    durationMinutes: doc.durationMinutes,
    price: doc.price,
    rating: doc.rating ?? 4.8,
    reviewsCount: doc.reviewsCount ?? 24,
    productIds: Array.isArray(doc.productIds)
      ? doc.productIds.map((id) => id.toString())
      : [],
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
  };
}
