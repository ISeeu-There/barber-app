import { BookingStatus, CheckInStatus, QueueStatus } from '../appointments/appointment.model.ts';
import { QueuePolicyType } from '../barbers/barber.model.ts';
import { NotificationDeliveryStatus } from '../notifications/notification.model.ts';

export interface BarberQueueCustomerItemDTO {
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

export interface BarberDailyQueueDTO {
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
  customers: BarberQueueCustomerItemDTO[];
}

export interface ClientQueueNodeDTO {
  appointmentId: string;
  queueNumber: number;
  status: QueueStatus;
  checkInStatus: CheckInStatus;
  isCurrentUser: boolean;
  label: string;
}

export interface ClientLiveQueueDTO {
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
  entries: ClientQueueNodeDTO[];
}
