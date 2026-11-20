import crypto from 'crypto';
import { ClientSession } from 'mongoose';
import { OutboxEventModel, OutboxEventDocument } from './outboxEvent.model.ts';
import { DomainEventType } from '../events/domainEvents.ts';

export interface EnqueueEventInput {
  eventType: DomainEventType;
  aggregateType: string;
  aggregateId: string;
  payload: Record<string, unknown>;
}

export class OutboxRepository {
  async enqueue(input: EnqueueEventInput, session?: ClientSession): Promise<OutboxEventDocument> {
    const eventId = crypto.randomUUID();
    const [doc] = await OutboxEventModel.create(
      [
        {
          eventId,
          eventType: input.eventType,
          aggregateType: input.aggregateType,
          aggregateId: input.aggregateId,
          payload: {
            ...input.payload,
            eventId,
            eventType: input.eventType,
            occurredAt: new Date().toISOString(),
          },
          status: 'pending',
          attempts: 0,
          nextAttemptAt: new Date(),
        },
      ],
      { session }
    );
    return doc;
  }

  async claimPendingBatch(limit = 25): Promise<OutboxEventDocument[]> {
    const now = new Date();
    return OutboxEventModel.find({
      status: 'pending',
      nextAttemptAt: { $lte: now },
    })
      .sort({ createdAt: 1 })
      .limit(limit);
  }

  async markPublished(id: string): Promise<void> {
    await OutboxEventModel.updateOne(
      { _id: id },
      { $set: { status: 'published', publishedAt: new Date() } }
    );
  }

  async markFailedAttempt(id: string, attempts: number, errorMessage: string): Promise<void> {
    const backoffMs = Math.min(60_000, 1000 * Math.pow(2, attempts));
    await OutboxEventModel.updateOne(
      { _id: id },
      {
        $set: {
          status: attempts >= 8 ? 'failed' : 'pending',
          attempts,
          nextAttemptAt: new Date(Date.now() + backoffMs),
          lastError: errorMessage.slice(0, 400),
        },
      }
    );
  }
}

export const outboxRepo = new OutboxRepository();
