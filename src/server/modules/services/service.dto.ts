import { ServiceDocument } from './service.model.ts';

export interface ServiceDTO {
  id: string;
  barberId: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
  sortOrder: number;
}

export function toServiceDTO(doc: ServiceDocument): ServiceDTO {
  return {
    id: doc._id.toString(),
    barberId: doc.barberId.toString(),
    name: doc.name,
    description: doc.description,
    durationMinutes: doc.durationMinutes,
    price: doc.price,
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
  };
}
