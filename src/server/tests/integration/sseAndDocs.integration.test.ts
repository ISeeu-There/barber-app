import http from 'http';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../app.ts';
import { startTestDatabase, resetTestDatabase, stopTestDatabase } from '../setupTestDb.ts';
import { BarberModel } from '../../modules/barbers/barber.model.ts';
import { ServiceModel } from '../../modules/services/service.model.ts';
import { sseBroker } from '../../infrastructure/events/sseBroker.ts';
import { flushOutboxOnce } from '../../infrastructure/outbox/outboxRelay.ts';
import { formatDateKey } from '../../core/utils/dateKey.ts';

function nextWorkingDateKey(offset = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatDateKey(d);
}

describe('Integration: SSE Real-Time Delivery, Outbox Relay, Cancel/Skip/Reset & OpenAPI', () => {
  const app = createApiApp();
  let clientToken = '';
  let yassineToken = '';
  let yassineId = '';
  let yassineServiceId = '';

  beforeAll(async () => {
    await startTestDatabase();
    sseBroker.init();
  });

  beforeEach(async () => {
    await resetTestDatabase();

    const [c1, b1] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: 'atoutassem@gmail.com',
        password: 'Barberly2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'yassine@barberly.app',
        password: 'Barber2026!',
      }),
    ]);

    clientToken = c1.body.data.accessToken;
    yassineToken = b1.body.data.accessToken;

    const yassine = await BarberModel.findOne({ slug: 'yassine' });
    yassineId = yassine!._id.toString();
    const svc = await ServiceModel.findOne({ barberId: yassine!._id });
    yassineServiceId = svc!._id.toString();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('serves OpenAPI 3.0 spec at /api/docs.json with daily queue endpoints', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.paths['/appointments']).toBeDefined();
    expect(res.body.paths['/queue/{appointmentId}/notify']).toBeDefined();
    expect(res.body.paths['/events/stream']).toBeDefined();
  });

  it('pushes real-time ClientNotified SSE frame to connected client when Outbox flushes', async () => {
    const dateKey = nextWorkingDateKey(4);
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    expect(bookRes.status).toBe(201);
    const aptId = bookRes.body.data.id;

    // Spin up temporary HTTP server to read live SSE stream chunks
    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const address = server.address() as { port: number };

    try {
      const receivedChunks: string[] = [];

      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('SSE stream timed out')), 5000);

        const req = http.get(
          `http://127.0.0.1:${address.port}/api/events/stream?access_token=${encodeURIComponent(
            clientToken
          )}`,
          (res) => {
            expect(res.statusCode).toBe(200);
            expect(res.headers['content-type']).toContain('text/event-stream');

            res.on('data', async (chunk: Buffer) => {
              const text = chunk.toString('utf8');
              receivedChunks.push(text);

              if (text.includes('event: connected')) {
                // Trigger barber notify + flush outbox immediately
                const notifyRes = await request(app)
                  .post(`/api/queue/${aptId}/notify`)
                  .set('Authorization', `Bearer ${yassineToken}`);
                expect(notifyRes.status).toBe(200);
                await flushOutboxOnce();
              }

              const combined = receivedChunks.join('');
              if (combined.includes('event: ClientNotified')) {
                clearTimeout(timeout);
                req.destroy();
                resolve();
              }
            });
          }
        );

        req.on('error', (err) => {
          // Ignore ECONNRESET triggered by req.destroy() after assertion succeeds
          if (!receivedChunks.join('').includes('event: ClientNotified')) {
            clearTimeout(timeout);
            reject(err);
          }
        });
      });

      const fullStream = receivedChunks.join('');
      expect(fullStream).toContain('event: ClientNotified');
      expect(fullStream).toContain(aptId);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('supports skip no-show, client cancel, and safeguarded daily queue reset', async () => {
    const dateKey = nextWorkingDateKey(5);

    const b1 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    expect(b1.status).toBe(201);
    const apt1Id = b1.body.data.id;

    // Barber skips apt1 as no-show
    const skipRes = await request(app)
      .post(`/api/queue/${apt1Id}/skip`)
      .set('Authorization', `Bearer ${yassineToken}`);
    expect(skipRes.status).toBe(200);
    expect(skipRes.body.data.queueStatus).toBe('skipped');
    expect(skipRes.body.data.bookingStatus).toBe('no_show');

    // Client books again for same day and cancels it
    const b2 = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    expect(b2.status).toBe(201);
    const apt2Id = b2.body.data.id;

    const cancelRes = await request(app)
      .post(`/api/appointments/${apt2Id}/cancel`)
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ reason: 'Running late' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.bookingStatus).toBe('cancelled');

    // Reset queue requires explicit confirmReset: true
    const badReset = await request(app)
      .post(`/api/barbers/${yassineId}/queue/reset`)
      .set('Authorization', `Bearer ${yassineToken}`)
      .send({ dateKey });
    expect(badReset.status).toBe(400);

    const goodReset = await request(app)
      .post(`/api/barbers/${yassineId}/queue/reset`)
      .set('Authorization', `Bearer ${yassineToken}`)
      .send({ dateKey, confirmReset: true });
    expect(goodReset.status).toBe(200);
    expect(goodReset.body.data.sessionStatus).toBe('open');
  });
});
