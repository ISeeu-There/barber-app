import { describe, it, expect } from 'vitest';
import { Types } from 'mongoose';
import {
  assertValidBookingTransition,
  assertValidQueueTransition,
} from '../../modules/appointments/appointment.stateMachine.ts';
import {
  FifoQueuePolicy,
  HybridQueuePolicy,
} from '../../modules/queue/queuePolicy.strategy.ts';
import { QueueEntrySubdoc } from '../../modules/queue/queueSession.model.ts';
import { formatDateKey, getDayKeyFromDateKey } from '../../core/utils/dateKey.ts';

function makeEntry(
  queueNumber: number,
  status: QueueEntrySubdoc['status'],
  checkInStatus: QueueEntrySubdoc['checkInStatus'],
  notifiedAt?: Date
): QueueEntrySubdoc {
  return {
    appointmentId: new Types.ObjectId(),
    clientId: new Types.ObjectId(),
    clientName: `Client ${queueNumber}`,
    serviceName: 'Classic Cut',
    durationMinutes: 30,
    queueNumber,
    status,
    checkInStatus,
    notifiedAt,
    bookingCreatedAt: new Date(),
  };
}

describe('Unit: State Machines & Queue Policy Strategy', () => {
  it('enforces valid booking and queue state transitions', () => {
    expect(() => assertValidBookingTransition('confirmed', 'completed')).not.toThrow();
    expect(() => assertValidBookingTransition('confirmed', 'cancelled')).not.toThrow();
    expect(() => assertValidBookingTransition('completed', 'cancelled')).toThrow();
    expect(() => assertValidBookingTransition('cancelled', 'confirmed')).toThrow();

    expect(() => assertValidQueueTransition('waiting', 'notified')).not.toThrow();
    expect(() => assertValidQueueTransition('notified', 'in_service')).not.toThrow();
    expect(() => assertValidQueueTransition('in_service', 'completed')).not.toThrow();
    expect(() => assertValidQueueTransition('completed', 'in_service')).toThrow();
    expect(() => assertValidQueueTransition('in_service', 'skipped')).toThrow();
  });

  it('orders active queue entries under Hybrid policy (checked-in prioritized within booking order)', () => {
    const policy = new HybridQueuePolicy();
    const e1 = makeEntry(1, 'in_service', 'checked_in');
    const e2 = makeEntry(2, 'waiting', 'not_checked_in');
    const e3 = makeEntry(3, 'waiting', 'checked_in');
    const e4 = makeEntry(4, 'notified', 'checked_in', new Date());

    const orderedWaiting = policy.orderWaitingEntries([e1, e2, e3, e4]);
    expect(orderedWaiting.map((e) => e.queueNumber)).toEqual([3, 4, 2]);

    const positions = policy.computePositions([e1, e2, e3, e4]);
    expect(positions.find((p) => p.queueNumber === 1)).toMatchObject({
      positionInQueue: 1,
      peopleAhead: 0,
    });
    expect(positions.find((p) => p.queueNumber === 3)).toMatchObject({
      positionInQueue: 2,
      peopleAhead: 1,
    });
    expect(positions.find((p) => p.queueNumber === 2)).toMatchObject({
      positionInQueue: 4,
      peopleAhead: 3,
    });
  });

  it('selects next un-notified waiting client in booking order', () => {
    const policy = new HybridQueuePolicy();
    const e1 = makeEntry(1, 'notified', 'not_checked_in', new Date());
    const e2 = makeEntry(2, 'waiting', 'not_checked_in');
    const e3 = makeEntry(3, 'waiting', 'checked_in');

    const nextToNotify = policy.selectNextEligibleToNotify([e1, e2, e3]);
    expect(nextToNotify?.queueNumber).toBe(2);
  });

  it('orders strictly by queueNumber under FIFO policy', () => {
    const policy = new FifoQueuePolicy();
    const e2 = makeEntry(2, 'waiting', 'not_checked_in');
    const e3 = makeEntry(3, 'waiting', 'checked_in');

    expect(policy.orderWaitingEntries([e3, e2]).map((e) => e.queueNumber)).toEqual([2, 3]);
  });

  it('resolves dateKey weekdays accurately', () => {
    expect(getDayKeyFromDateKey('2026-11-16')).toBe('MON');
    expect(formatDateKey(new Date(2026, 10, 16))).toBe('2026-11-16');
  });
});
