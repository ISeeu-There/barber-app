export type DomainEventType =
  | 'BookingCreated'
  | 'BookingCancelled'
  | 'ClientCheckedIn'
  | 'ClientNotified'
  | 'QueueAdvanced'
  | 'ServiceStarted'
  | 'ServiceCompleted'
  | 'ClientSkipped'
  | 'QueueReset';

export interface DomainEvent<TPayload extends Record<string, unknown> = Record<string, unknown>> {
  eventId: string;
  eventType: DomainEventType;
  aggregateType: string;
  aggregateId: string;
  barberId?: string;
  clientId?: string;
  dateKey?: string;
  occurredAt: string;
  payload: TPayload;
}
