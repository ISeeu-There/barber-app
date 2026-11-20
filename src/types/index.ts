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

export type UserRole = 'client' | 'barber' | 'admin';

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type CheckInStatus = 'not_checked_in' | 'checked_in';
export type QueueStatus =
  | 'waiting'
  | 'notified'
  | 'in_service'
  | 'completed'
  | 'skipped'
  | 'cancelled';

export type QueuePolicyType = 'hybrid' | 'fifo' | 'checked_in_first';
export type NotificationDeliveryStatus = 'pending' | 'sent' | 'failed';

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
  allowWalkIns: boolean;
  queuePolicy: QueuePolicyType;
  noShowGraceMinutes: number;
}

export interface DateOverride {
  dateKey: string;
  isClosed: boolean;
  maxClientsOverride?: number;
  reason?: string;
}

export interface ServiceOption {
  id: string;
  barberId: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
  isActive: boolean;
}

export interface Barber {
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
  workingDays: WorkingDayConfig[];
  capacityConfig: DailyCapacityConfig;
  dateOverrides: DateOverride[];
  services?: ServiceOption[];
}

export interface DayAvailability {
  dateKey: string;
  dayOfWeek: DayKey;
  isAvailable: boolean;
  isOffDay: boolean;
  isFull: boolean;
  maxCapacity: number;
  bookedCount: number;
  remainingSpots: number;
  reason?: string;
}

export interface DayOption {
  dateKey: string;
  dayOfWeek: DayKey;
  dayNumber: number;
  month: string;
  fullDate: string;
  isAvailable: boolean;
}

export interface Appointment {
  id: string;
  barberId: string;
  clientId: string;
  dateKey: string;
  dateString: string;
  dayAbbr: string;
  dayNumber: number;
  monthAbbr: string;
  queueNumber: number;
  serviceId: string;
  serviceSnapshot: {
    serviceId: string;
    name: string;
    description: string;
    durationMinutes: number;
    price: number;
  };
  bookingStatus: BookingStatus;
  checkInStatus: CheckInStatus;
  queueStatus: QueueStatus;
  notifiedAt?: string;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  skippedAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
  barber?: {
    id: string;
    slug: string;
    name: string;
    role: string;
    chairNumber: number;
    avatar: string;
    rating: number;
  };
  client?: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
}

export interface ClientQueueNode {
  appointmentId: string;
  queueNumber: number;
  status: QueueStatus;
  checkInStatus: CheckInStatus;
  isCurrentUser: boolean;
  label: string;
}

export interface ClientLiveQueue {
  appointmentId: string;
  barber: {
    id: string;
    name: string;
    role: string;
    chairNumber: number;
    avatar: string;
    rating: number;
  };
  dateKey: string;
  dateString: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  queueNumber: number;
  currentPosition: number | null;
  peopleAhead: number;
  currentServing: number | null;
  bookingStatus: BookingStatus;
  queueStatus: QueueStatus;
  checkInStatus: CheckInStatus;
  isCheckedIn: boolean;
  isNotified: boolean;
  notifiedAt?: string;
  notificationDeliveryStatus?: NotificationDeliveryStatus;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  estimatedWaitMinutes: number;
  statusBannerMessage: string;
  entries: ClientQueueNode[];
}

export interface BarberQueueCustomerItem {
  appointmentId: string;
  queueNumber: number;
  clientId: string;
  clientName: string;
  clientPhone: string;
  serviceName: string;
  durationMinutes: number;
  price: number;
  bookingStatus: BookingStatus;
  queueStatus: QueueStatus;
  checkInStatus: CheckInStatus;
  positionInQueue: number | null;
  isNotified: boolean;
  notifiedAt?: string;
  notificationDeliveryStatus?: NotificationDeliveryStatus;
  checkedInAt?: string;
  startedAt?: string;
  completedAt?: string;
  bookingCreatedAt: string;
  canNotify: boolean;
}

export interface BarberDailyQueue {
  barberId: string;
  barberName: string;
  chairNumber: number;
  dateKey: string;
  dateString: string;
  sessionStatus: 'open' | 'paused' | 'closed';
  queuePolicy: QueuePolicyType;
  maxCapacity: number;
  activeBookingsCount: number;
  lastIssuedTicket: number;
  currentServing: number | null;
  estimatedWaitMinutes: number;
  customers: BarberQueueCustomerItem[];
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  appointmentId?: string;
  type: string;
  title: string;
  message: string;
  deliveryStatus: NotificationDeliveryStatus;
  readAt?: string;
  sentAt?: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarInitial: string;
  avatarImage?: string;
  isEmailVerified: boolean;
}

export interface AdminBarberItem {
  barberId: string;
  userId: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  roleTitle: string;
  chairNumber: number;
  maxClientsPerDay: number;
  specialties: string[];
  isActive: boolean;
  groups: Array<{ groupId: string; name: string }>;
  createdAt: string;
}

export interface AdminBarberGroup {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  barberCount: number;
  barbers: Array<{
    barberId: string;
    name: string;
    email: string;
    chairNumber: number;
    roleTitle: string;
    isActive: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}
