import { Response } from 'express';
import { AuthenticatedUser } from '../../core/middleware/auth.middleware.ts';
import { DomainEvent } from './domainEvents.ts';
import { eventBus } from './eventBus.ts';

interface SseClient {
  id: string;
  res: Response;
  user: AuthenticatedUser;
  barberId?: string;
}

const MAX_REPLAY_BUFFER = 200;

class SseBroker {
  private clients = new Map<string, SseClient>();
  private replayBuffer: DomainEvent[] = [];
  private unsubBus: (() => void) | null = null;

  init(): void {
    if (this.unsubBus) return;
    this.unsubBus = eventBus.subscribeAll((event) => {
      this.replayBuffer.push(event);
      if (this.replayBuffer.length > MAX_REPLAY_BUFFER) {
        this.replayBuffer.shift();
      }
      this.broadcast(event);
    });
  }

  private isEventVisibleToClient(client: SseClient, event: DomainEvent): boolean {
    if (client.user.role === 'admin') return true;
    if (client.user.role === 'barber') {
      return !event.barberId || event.barberId === client.barberId;
    }
    // Clients receive their own personal events + QueueAdvanced/ServiceStarted/ServiceCompleted for active barbers
    if (event.clientId && event.clientId === client.user.userId) return true;
    if (
      event.eventType === 'QueueAdvanced' ||
      event.eventType === 'ServiceStarted' ||
      event.eventType === 'ServiceCompleted' ||
      event.eventType === 'ClientCheckedIn' ||
      event.eventType === 'ClientSkipped' ||
      event.eventType === 'QueueReset'
    ) {
      return true;
    }
    return false;
  }

  private formatSseFrame(event: DomainEvent): string {
    return `id: ${event.eventId}\nevent: ${event.eventType}\ndata: ${JSON.stringify(event)}\n\n`;
  }

  addClient(
    id: string,
    res: Response,
    user: AuthenticatedUser,
    barberId?: string,
    lastEventId?: string
  ): () => void {
    this.init();
    const client: SseClient = { id, res, user, barberId };
    this.clients.set(id, client);

    // Send initial retry & connected event
    res.write(`retry: 3000\n`);
    res.write(`event: connected\ndata: ${JSON.stringify({ connected: true, userId: user.userId })}\n\n`);

    // Replay missed events if client reconnected with Last-Event-ID
    if (lastEventId) {
      const idx = this.replayBuffer.findIndex((e) => e.eventId === lastEventId);
      if (idx !== -1 && idx + 1 < this.replayBuffer.length) {
        const missed = this.replayBuffer.slice(idx + 1);
        for (const ev of missed) {
          if (this.isEventVisibleToClient(client, ev)) {
            res.write(this.formatSseFrame(ev));
          }
        }
      }
    }

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(`: heartbeat ${Date.now()}\n\n`);
      }
    }, 20_000);
    heartbeat.unref?.();

    return () => {
      clearInterval(heartbeat);
      this.clients.delete(id);
    };
  }

  broadcast(event: DomainEvent): void {
    const frame = this.formatSseFrame(event);
    for (const client of this.clients.values()) {
      if (!client.res.writableEnded && this.isEventVisibleToClient(client, event)) {
        client.res.write(frame);
      }
    }
  }
}

export const sseBroker = new SseBroker();
