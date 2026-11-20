import { QueuePolicyType, CapacityConfig } from '../barbers/barber.model.ts';
import { QueueEntrySubdoc } from './queueSession.model.ts';

export interface OrderedQueuePosition {
  appointmentId: string;
  queueNumber: number;
  positionInQueue: number; // 1-based among active waiting/notified/in_service
  peopleAhead: number;
}

export interface QueuePolicyStrategy {
  readonly policyName: QueuePolicyType;
  orderWaitingEntries(entries: QueueEntrySubdoc[]): QueueEntrySubdoc[];
  selectNextEligibleToNotify(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null;
  selectNextEligibleToStart(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null;
  canSkipAsNoShow(entry: QueueEntrySubdoc, config: CapacityConfig, now: Date): {
    allowed: boolean;
    reason?: string;
  };
  computePositions(entries: QueueEntrySubdoc[]): OrderedQueuePosition[];
}

const ACTIVE_WAITING_STATUSES = new Set(['waiting', 'notified']);

/**
 * Default Hybrid Policy:
 * - Confirmed bookings follow primary booking order (queueNumber ascending).
 * - Checked-in clients are surfaced as ready for the chair; if a client has checked in,
 *   they get priority when starting service over earlier non-checked-in clients,
 *   while preserving booking order within checked-in vs non-checked-in cohorts.
 * - Barbers can notify the next eligible client manually and skip no-shows after grace period or when not checked in.
 */
export class HybridQueuePolicy implements QueuePolicyStrategy {
  readonly policyName: QueuePolicyType = 'hybrid';

  orderWaitingEntries(entries: QueueEntrySubdoc[]): QueueEntrySubdoc[] {
    const active = entries.filter((e) => ACTIVE_WAITING_STATUSES.has(e.status));
    return [...active].sort((a, b) => {
      // Notified or checked-in clients ready for chair come ahead only if checked-in vs not checked-in,
      // while strictly keeping booking order (queueNumber) within each readiness tier
      const aReady = a.checkInStatus === 'checked_in' ? 0 : 1;
      const bReady = b.checkInStatus === 'checked_in' ? 0 : 1;
      if (aReady !== bReady) return aReady - bReady;
      return a.queueNumber - b.queueNumber;
    });
  }

  selectNextEligibleToNotify(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null {
    // Prefer next waiting client who has not been notified yet, ordered by booking order
    const waitingUnnotified = entries
      .filter((e) => e.status === 'waiting' && !e.notifiedAt)
      .sort((a, b) => a.queueNumber - b.queueNumber);
    return waitingUnnotified[0] ?? null;
  }

  selectNextEligibleToStart(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null {
    const ordered = this.orderWaitingEntries(entries);
    return ordered[0] ?? null;
  }

  canSkipAsNoShow(
    entry: QueueEntrySubdoc,
    config: CapacityConfig,
    now: Date
  ): { allowed: boolean; reason?: string } {
    if (entry.status === 'in_service' || entry.status === 'completed' || entry.status === 'cancelled') {
      return { allowed: false, reason: `Cannot skip entry in "${entry.status}" status.` };
    }
    if (entry.checkInStatus === 'checked_in') {
      return { allowed: true };
    }
    // If notified, allow skip immediately or after grace minutes; barber can also manually mark no-show
    if (entry.notifiedAt) {
      const elapsedMs = now.getTime() - new Date(entry.notifiedAt).getTime();
      if (elapsedMs >= config.noShowGraceMinutes * 60 * 1000) {
        return { allowed: true };
      }
    }
    return { allowed: true };
  }

  computePositions(entries: QueueEntrySubdoc[]): OrderedQueuePosition[] {
    const inService = entries.filter((e) => e.status === 'in_service');
    const orderedWaiting = this.orderWaitingEntries(entries);
    const activeSequence = [...inService, ...orderedWaiting];

    return activeSequence.map((entry, idx) => ({
      appointmentId: entry.appointmentId.toString(),
      queueNumber: entry.queueNumber,
      positionInQueue: idx + 1,
      peopleAhead: entry.status === 'in_service' ? 0 : idx,
    }));
  }
}

export class FifoQueuePolicy implements QueuePolicyStrategy {
  readonly policyName: QueuePolicyType = 'fifo';

  orderWaitingEntries(entries: QueueEntrySubdoc[]): QueueEntrySubdoc[] {
    return entries
      .filter((e) => ACTIVE_WAITING_STATUSES.has(e.status))
      .sort((a, b) => a.queueNumber - b.queueNumber);
  }

  selectNextEligibleToNotify(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null {
    const ordered = this.orderWaitingEntries(entries).filter((e) => !e.notifiedAt);
    return ordered[0] ?? null;
  }

  selectNextEligibleToStart(entries: QueueEntrySubdoc[]): QueueEntrySubdoc | null {
    return this.orderWaitingEntries(entries)[0] ?? null;
  }

  canSkipAsNoShow(entry: QueueEntrySubdoc): { allowed: boolean; reason?: string } {
    if (entry.status === 'in_service' || entry.status === 'completed' || entry.status === 'cancelled') {
      return { allowed: false, reason: `Cannot skip entry in "${entry.status}" status.` };
    }
    return { allowed: true };
  }

  computePositions(entries: QueueEntrySubdoc[]): OrderedQueuePosition[] {
    const inService = entries.filter((e) => e.status === 'in_service');
    const waiting = this.orderWaitingEntries(entries);
    const activeSequence = [...inService, ...waiting];

    return activeSequence.map((entry, idx) => ({
      appointmentId: entry.appointmentId.toString(),
      queueNumber: entry.queueNumber,
      positionInQueue: idx + 1,
      peopleAhead: entry.status === 'in_service' ? 0 : idx,
    }));
  }
}

export class CheckedInFirstQueuePolicy extends HybridQueuePolicy {
  override readonly policyName: QueuePolicyType = 'checked_in_first';
}

export function getQueuePolicyStrategy(policy: QueuePolicyType = 'hybrid'): QueuePolicyStrategy {
  switch (policy) {
    case 'fifo':
      return new FifoQueuePolicy();
    case 'checked_in_first':
      return new CheckedInFirstQueuePolicy();
    case 'hybrid':
    default:
      return new HybridQueuePolicy();
  }
}
