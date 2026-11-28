import { ProductDocument } from './product.model.ts';

export interface ProductDTO {
  id: string;
  barberId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export function toProductDTO(doc: ProductDocument): ProductDTO {
  return {
    id: doc._id.toString(),
    barberId: doc.barberId.toString(),
    name: doc.name,
    description: doc.description || '',
    price: doc.price,
    imageUrl: doc.imageUrl || '',
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
  };
}
