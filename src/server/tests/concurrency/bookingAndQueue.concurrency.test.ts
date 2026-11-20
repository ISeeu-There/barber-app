import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../app.ts';
import { startTestDatabase, resetTestDatabase, stopTestDatabase } from '../setupTestDb.ts';
import { BarberModel } from '../../modules/barbers/barber.model.ts';
import { ServiceModel } from '../../modules/services/service.model.ts';
import { AppointmentModel } from '../../modules/appointments/appointment.model.ts';
import { QueueSessionModel } from '../../modules/queue/queueSession.model.ts';
import { NotificationModel } from '../../modules/notifications/notification.model.ts';
import { formatDateKey } from '../../core/utils/dateKey.ts';

function nextWorkingDateKey(offset = 4): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatDateKey(d);
}

describe('Concurrency & Data Integrity: Parallel Races under MongoDB Transactions', () => {
  const app = createApiApp();
  let clientToken = '';
  let secondClientToken = '';
  let yassineToken = '';
  let yassineId = '';
  let yassineServiceId = '';

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();

    const [c1, c2, b1] = await Promise.all([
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
    ]);

    clientToken = c1.body.data.accessToken;
    secondClientToken = c2.body.data.accessToken;
    yassineToken = b1.body.data.accessToken;

    const yassine = await BarberModel.findOne({ slug: 'yassine' });
    yassineId = yassine!._id.toString();
    const svc = await ServiceModel.findOne({ barberId: yassine!._id });
    yassineServiceId = svc!._id.toString();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('prevents overselling when 10 clients race simultaneously for the final daily spot', async () => {
    const dateKey = nextWorkingDateKey(5);

    // Set daily capacity to 3 and fill 2 spots first
    await request(app)
      .patch(`/api/barbers/${yassineId}/capacity`)
      .set('Authorization', `Bearer ${yassineToken}`)
      .send({ maxClientsPerDay: 3, autoCloseWhenFull: true });

    await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${secondClientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    // 10 simultaneous booking requests racing for the 3rd and final capacity spot
    const racePromises = Array.from({ length: 10 }, (_, idx) =>
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${idx % 2 === 0 ? clientToken : secondClientToken}`)
        .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey })
    );

    const results = await Promise.all(racePromises);
    const successes = results.filter((r) => r.status === 201);
    const rejections = results.filter((r) => r.status === 409);

    expect(successes).toHaveLength(1);
    expect(rejections).toHaveLength(9);

    const sessionDoc = await QueueSessionModel.findOne({ barberId: yassineId, dateKey });
    expect(sessionDoc!.activeBookingsCount).toBe(3);
    expect(sessionDoc!.entries).toHaveLength(3);
  });

  it('allocates strictly unique contiguous queue numbers when 8 clients book concurrently', async () => {
    const dateKey = nextWorkingDateKey(6);

    const bookings = await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        request(app)
          .post('/api/appointments')
          .set('Authorization', `Bearer ${idx % 2 === 0 ? clientToken : secondClientToken}`)
          .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey })
      )
    );

    expect(bookings.every((b) => b.status === 201)).toBe(true);
    const tickets = bookings.map((b) => b.body.data.queueNumber).sort((a, b) => a - b);
    expect(tickets).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);

    const count = await AppointmentModel.countDocuments({ barberId: yassineId, dateKey });
    expect(count).toBe(8);
  });

  it('prevents two clients from being served simultaneously when barber actions race', async () => {
    const dateKey = nextWorkingDateKey(7);

    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    const b2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${secondClientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/queue/${b1.body.data.id}/start`)
        .set('Authorization', `Bearer ${yassineToken}`),
      request(app)
        .post(`/api/queue/${b2.body.data.id}/start`)
        .set('Authorization', `Bearer ${yassineToken}`),
    ]);

    const ok = [r1, r2].filter((r) => r.status === 200);
    const conflict = [r1, r2].filter((r) => r.status === 409);

    expect(ok).toHaveLength(1);
    expect(conflict).toHaveLength(1);

    const inServiceCount = await AppointmentModel.countDocuments({
      barberId: yassineId,
      dateKey,
      queueStatus: 'in_service',
    });
    expect(inServiceCount).toBe(1);
  });

  it('prevents duplicate notifications when notify is triggered concurrently', async () => {
    const dateKey = nextWorkingDateKey(8);
    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    const aptId = b1.body.data.id;

    const parallelNotifies = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app)
          .post(`/api/queue/${aptId}/notify`)
          .set('Authorization', `Bearer ${yassineToken}`)
      )
    );

    const succeeded = parallelNotifies.filter((r) => r.status === 200);
    const rejected = parallelNotifies.filter((r) => r.status === 409);

    expect(succeeded).toHaveLength(1);
    expect(rejected).toHaveLength(4);

    const notifCount = await NotificationModel.countDocuments({
      appointmentId: aptId,
      type: 'turn_approaching',
      channel: 'in_app',
    });
    expect(notifCount).toBe(1);
  });

  it('maintains consistent state when cancellation and queue start race simultaneously', async () => {
    const dateKey = nextWorkingDateKey(9);
    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });

    const aptId = b1.body.data.id;

    const [cancelRes, startRes] = await Promise.all([
      request(app)
        .post(`/api/appointments/${aptId}/cancel`)
        .set('Authorization', `Bearer ${clientToken}`)
        .send({ reason: 'Cannot make it' }),
      request(app)
        .post(`/api/queue/${aptId}/start`)
        .set('Authorization', `Bearer ${yassineToken}`),
    ]);

    // Either cancel won before start, or start won and cancel followed, or one conflicted;
    // in ALL cases final Appointment state and QueueSession state MUST agree!
    expect([200, 409]).toContain(cancelRes.status);
    expect([200, 409]).toContain(startRes.status);

    const finalApt = await AppointmentModel.findById(aptId);
    const finalSession = await QueueSessionModel.findOne({ barberId: yassineId, dateKey });

    const entry = finalSession!.entries.find((e) => e.appointmentId.toString() === aptId);
    expect(entry).toBeDefined();
    expect(entry!.status).toBe(finalApt!.queueStatus);

    if (finalApt!.bookingStatus === 'cancelled') {
      expect(finalApt!.queueStatus).toBe('cancelled');
      expect(finalSession!.currentServing).toBeNull();
      expect(finalSession!.activeBookingsCount).toBe(0);
    } else {
      expect(finalApt!.queueStatus).toBe('in_service');
      expect(finalSession!.currentServing).toBe(finalApt!.queueNumber);
    }
  });
});
