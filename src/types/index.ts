export type ScreenType =
  | 'splash'
  | 'home'
  | 'confirmation'
  | 'appointments'
  | 'queue'
  | 'profile';

export type AppointmentsTab = 'upcoming' | 'past';

export interface Barber {
  id: string;
  name: string;
  role: string;
  rating: number;
  reviewsCount: number;
  avatar: string;
  specialties: string[];
  experience: string;
  bio: string;
}

export interface DayOption {
  dayOfWeek: string;
  dayNumber: number;
  month: string;
  fullDate: string;
  isAvailable: boolean;
}

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface Appointment {
  id: string;
  barberId: string;
  barberName: string;
  barberRole: string;
  barberAvatar: string;
  barberRating: number;
  dateString: string;
  dayAbbr: string;
  dayNumber: number;
  monthAbbr: string;
  timeSlot: string;
  queuePosition: number;
  status: 'upcoming' | 'past';
}

export interface QueueEntry {
  id: number;
  number: string;
  status: 'Finished' | 'In service' | 'Your turn is coming' | 'Waiting';
  time: string;
  isUser: boolean;
  name?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  avatarInitial: string;
  avatarImage?: string;
}
