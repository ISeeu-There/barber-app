import { BarberDocument, WorkingDayEntry, CapacityConfig, DateOverrideEntry } from './barber.model.ts';
import { ServiceDTO } from '../services/service.dto.ts';
import { ProductDTO } from '../products/product.dto.ts';

export interface BarberDTO {
  id: string;
  userId: string;
  slug: string;
  name: string;
  role: string;
  chairNumber: number;
  rating: number;
  reviewsCount: number;
  avatar: string;
  specialties: string[];
  experience: string;
  bio: string;
  workingDays: WorkingDayEntry[];
  capacityConfig: CapacityConfig;
  dateOverrides: DateOverrideEntry[];
  services?: ServiceDTO[];
  products?: ProductDTO[];
}

export interface DayAvailabilityDTO {
  dateKey: string;
  dayOfWeek: string;
  isAvailable: boolean;
  isOffDay: boolean;
  isFull: boolean;
  maxCapacity: number;
  bookedCount: number;
  remainingSpots: number;
  availableBarberIds?: string[];
  reason?: string;
}

export function toBarberDTO(
  doc: BarberDocument,
  services?: ServiceDTO[],
  products?: ProductDTO[]
): BarberDTO {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    slug: doc.slug,
    name: doc.name,
    role: doc.roleTitle,
    chairNumber: doc.chairNumber,
    rating: doc.rating,
    reviewsCount: doc.reviewsCount,
    avatar: doc.avatar,
    specialties: doc.specialties,
    experience: doc.experience,
    bio: doc.bio,
    workingDays: doc.workingDays,
    capacityConfig: doc.capacityConfig,
    dateOverrides: doc.dateOverrides,
    ...(services ? { services } : {}),
    ...(products ? { products } : {}),
  };
}
