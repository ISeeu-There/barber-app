import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../app.ts';
import { startTestDatabase, resetTestDatabase, stopTestDatabase } from '../setupTestDb.ts';
import { BarberModel } from '../../modules/barbers/barber.model.ts';
import { ServiceModel } from '../../modules/services/service.model.ts';
import { NotificationModel } from '../../modules/notifications/notification.model.ts';
import { AuditLogModel } from '../../modules/admin/auditLog.model.ts';
import { OutboxEventModel } from '../../infrastructure/outbox/outboxEvent.model.ts';
import { formatDateKey } from '../../core/utils/dateKey.ts';

function nextWorkingDateKey(offset = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  // Skip Sunday (day 0) since Yassine is off Sundays in seed
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatDateKey(d);
}

describe('Integration: Daily Booking, Service Snapshots, Queue Actions & RBAC', () => {
  const app = createApiApp();
  let clientToken = '';
  let otherClientToken = '';
  let yassineToken = '';
  let omarToken = '';
  let yassineId = '';
  let yassineServiceId = '';

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();

    const [c1, c2, b1, b2] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: 'atoutassem@gmail.com',
        password: 'Barberly2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'tariq.h@example.com',
        password: 'Barberly2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'yassine@barberly.app',
        password: 'Barber2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'omar@barberly.app',
        password: 'Barber2026!',
      }),
    ]);

    clientToken = c1.body.data.accessToken;
    otherClientToken = c2.body.data.accessToken;
    yassineToken = b1.body.data.accessToken;
    omarToken = b2.body.data.accessToken;

    const yassine = await BarberModel.findOne({ slug: 'yassine' });
    yassineId = yassine!._id.toString();
    const svc = await ServiceModel.findOne({ barberId: yassine!._id });
    yassineServiceId = svc!._id.toString();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('creates confirmed daily booking immediately without time slots, assigns queue number, and preserves service snapshot', async () => {
    const dateKey = nextWorkingDateKey(2);
    const idempKey = 'booking-idemp-001';

    const createRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .set('Idempotency-Key', idempKey)
      .send({
        barberId: yassineId,
        serviceId: yassineServiceId,
        dateKey,
      });

    expect(createRes.status).toBe(201);
    const apt = createRes.body.data;
    expect(apt.bookingStatus).toBe('confirmed');
    expect(apt.checkInStatus).toBe('not_checked_in');
    expect(apt.queueStatus).toBe('waiting');
    expect(apt.queueNumber).toBe(1);
    expect(apt.timeSlot).toBeUndefined();
    expect(apt.serviceSnapshot.name).toBeTruthy();

    // Idempotent replay returns same booking without allocating #2
    const replayRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .set('Idempotency-Key', idempKey)
      .send({
        barberId: yassineId,
        serviceId: yassineServiceId,
        dateKey,
      });
    expect(replayRes.status).toBe(200);
    expect(replayRes.body.idempotentReplay).toBe(true);
    expect(replayRes.body.data.id).toBe(apt.id);
    expect(replayRes.body.data.queueNumber).toBe(1);

    // Client cannot access another client's appointment
    const forbiddenClientRes = await request(app)
      .get(`/api/appointments/${apt.id}`)
      .set('Authorization', `Bearer ${otherClientToken}`);
    expect(forbiddenClientRes.status).toBe(403);

    // Other barber (Omar) cannot manage Yassine's queue
    const forbiddenBarberRes = await request(app)
      .post(`/api/queue/${apt.id}/notify`)
      .set('Authorization', `Bearer ${omarToken}`);
    expect(forbiddenBarberRes.status).toBe(403);

    // Barbers cannot create client appointments
    const barberBookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${yassineToken}`)
      .send({
        barberId: yassineId,
        serviceId: yassineServiceId,
        dateKey,
      });
    expect(barberBookRes.status).toBe(403);
  });

  it('executes full barber queue lifecycle: check-in -> manual notify -> start -> complete with Outbox & Audit logs', async () => {
    const dateKey = nextWorkingDateKey(3);

    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${otherClientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    const b2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    const apt1Id = b1.body.data.id;
    const apt2Id = b2.body.data.id;

    // Client 2 checks live queue before notification
    const liveBefore = await request(app)
      .get(`/api/queue/${apt2Id}`)
      .set('Authorization', `Bearer ${clientToken}`);
    expect(liveBefore.status).toBe(200);
    expect(liveBefore.body.data.peopleAhead).toBe(1);
    expect(liveBefore.body.data.isNotified).toBe(false);
    expect(liveBefore.body.data.isCheckedIn).toBe(false);

    // Barber starts client 1, then manually notifies client 2
    const start1 = await request(app)
      .post(`/api/queue/${apt1Id}/start`)
      .set('Authorization', `Bearer ${yassineToken}`);
    expect(start1.status).toBe(200);

    const notify2 = await request(app)
      .post(`/api/queue/${apt2Id}/notify`)
      .set('Authorization', `Bearer ${yassineToken}`);
    expect(notify2.status).toBe(200);
    expect(notify2.body.data.queueStatus).toBe('notified');
    expect(notify2.body.data.notifiedAt).toBeTruthy();

    // Duplicate manual notify is rejected
    const dupNotify2 = await request(app)
      .post(`/api/queue/${apt2Id}/notify`)
      .set('Authorization', `Bearer ${yassineToken}`);
    expect(dupNotify2.status).toBe(409);

    // Client 2 checks live queue -> sees explicit notified message
    const liveNotified = await request(app)
      .get(`/api/queue/${apt2Id}`)
      .set('Authorization', `Bearer ${clientToken}`);
    expect(liveNotified.body.data.isNotified).toBe(true);
    expect(liveNotified.body.data.statusBannerMessage).toContain(
      "It's almost your turn! Please head to the barbershop."
    );

    // Check in client 2 and complete client 1
    const checkIn2 = await request(app)
      .post(`/api/queue/${apt2Id}/check-in`)
      .set('Authorization', `Bearer ${clientToken}`);
    expect(checkIn2.status).toBe(200);
    expect(checkIn2.body.data.checkInStatus).toBe('checked_in');

    const complete1 = await request(app)
      .post(`/api/queue/${apt1Id}/complete`)
      .set('Authorization', `Bearer ${yassineToken}`);
    expect(complete1.status).toBe(200);
    expect(complete1.body.data.bookingStatus).toBe('completed');

    // Verify Notification, OutboxEvent, and AuditLog records persisted
    const notifs = await NotificationModel.find({ appointmentId: apt2Id });
    expect(notifs.length).toBeGreaterThanOrEqual(1);
    const outboxEvents = await OutboxEventModel.find({ aggregateId: apt2Id });
    expect(outboxEvents.map((e) => e.eventType)).toContain('ClientNotified');
    const audits = await AuditLogModel.find({ entityId: apt2Id });
    expect(audits.map((a) => a.action)).toContain('QUEUE_CLIENT_NOTIFIED');
  });
});
