import { EventEmitter } from 'events';
import { DomainEvent } from './domainEvents.ts';

class DomainEventBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  publish(event: DomainEvent): void {
    this.emitter.emit('domain_event', event);
    this.emitter.emit(event.eventType, event);
  }

  subscribeAll(listener: (event: DomainEvent) => void): () => void {
    this.emitter.on('domain_event', listener);
    return () => {
      this.emitter.off('domain_event', listener);
    };
  }
}

export const eventBus = new DomainEventBus();
