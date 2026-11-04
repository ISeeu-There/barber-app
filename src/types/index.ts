export type ScreenType =
  | 'splash'
  | 'auth'
  | 'home'
  | 'confirmation'
  | 'appointments'
  | 'queue'
  | 'profile'
  | 'admin';

export type AppointmentsTab = 'upcoming' | 'past';

export type ApprovalStatus = 'pending' | 'accepted' | 'declined';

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
  approvalStatus: ApprovalStatus;
  clientName: string;
  clientPhone?: string;
  clientEmail?: string;
  serviceName?: string;
  requestedAt?: string;
  declineReason?: string;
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

export type DayKey = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';

export interface WorkingDayConfig {
  dayKey: DayKey;
  name: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

export interface DailyCapacityConfig {
  maxClientsPerDay: number;
  autoCloseWhenFull: boolean;
  slotDurationMinutes: number;
}
