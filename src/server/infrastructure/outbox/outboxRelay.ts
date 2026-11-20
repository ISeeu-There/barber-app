import { outboxRepo } from './outbox.repo.ts';
import { eventBus } from '../events/eventBus.ts';
import { DomainEvent, DomainEventType } from '../events/domainEvents.ts';

let timer: NodeJS.Timeout | null = null;
let isFlushing = false;

export async function flushOutboxOnce(): Promise<number> {
  if (isFlushing) return 0;
  isFlushing = true;
  let publishedCount = 0;

  try {
    const batch = await outboxRepo.claimPendingBatch(50);
    for (const row of batch) {
      try {
        const payload = (row.payload || {}) as Record<string, unknown>;
        const domainEvent: DomainEvent = {
          eventId: row.eventId,
          eventType: row.eventType as DomainEventType,
          aggregateType: row.aggregateType,
          aggregateId: row.aggregateId,
          barberId: typeof payload.barberId === 'string' ? payload.barberId : undefined,
          clientId: typeof payload.clientId === 'string' ? payload.clientId : undefined,
          dateKey: typeof payload.dateKey === 'string' ? payload.dateKey : undefined,
          occurredAt:
            typeof payload.occurredAt === 'string'
              ? payload.occurredAt
              : row.createdAt.toISOString(),
          payload,
        };

        eventBus.publish(domainEvent);
        await outboxRepo.markPublished(row._id.toString());
        publishedCount += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Outbox publish error';
        await outboxRepo.markFailedAttempt(row._id.toString(), row.attempts + 1, msg);
      }
    }
  } finally {
    isFlushing = false;
  }

  return publishedCount;
}

export function triggerOutboxRelay(): void {
  void flushOutboxOnce().catch((err) => {
    console.error('[OutboxRelay] Immediate flush error:', err);
  });
}

export function startOutboxRelayWorker(intervalMs = 2000): void {
  if (timer) return;
  timer = setInterval(() => {
    void flushOutboxOnce().catch((err) => {
      console.error('[OutboxRelay] Poll error:', err);
    });
  }, intervalMs);
  timer.unref?.();
}

export function stopOutboxRelayWorker(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
