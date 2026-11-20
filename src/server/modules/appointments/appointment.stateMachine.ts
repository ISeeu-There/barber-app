import { ConflictError } from '../../core/errors/AppError.ts';
import { BookingStatus, QueueStatus } from './appointment.model.ts';

const BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  confirmed: ['completed', 'cancelled', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: ['confirmed', 'cancelled'],
};

const QUEUE_TRANSITIONS: Record<QueueStatus, QueueStatus[]> = {
  waiting: ['notified', 'in_service', 'skipped', 'cancelled'],
  notified: ['in_service', 'skipped', 'cancelled'],
  in_service: ['completed', 'cancelled'],
  skipped: ['waiting', 'cancelled'],
  completed: [],
  cancelled: [],
};

export function assertValidBookingTransition(from: BookingStatus, to: BookingStatus): void {
  const allowed = BOOKING_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new ConflictError(
      `Invalid booking status transition from "${from}" to "${to}".`,
      'INVALID_BOOKING_TRANSITION'
    );
  }
}

export function assertValidQueueTransition(from: QueueStatus, to: QueueStatus): void {
  const allowed = QUEUE_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new ConflictError(
      `Invalid queue status transition from "${from}" to "${to}".`,
      'INVALID_QUEUE_TRANSITION'
    );
  }
}

export function canTransitionQueueStatus(from: QueueStatus, to: QueueStatus): boolean {
  return (QUEUE_TRANSITIONS[from] || []).includes(to);
}
