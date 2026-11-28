import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../app.ts';
import { startTestDatabase, resetTestDatabase, stopTestDatabase } from '../setupTestDb.ts';
import { BarberModel } from '../../modules/barbers/barber.model.ts';
import { ServiceModel } from '../../modules/services/service.model.ts';
import { AuditLogModel } from '../../modules/admin/auditLog.model.ts';
import { formatDateKey } from '../../core/utils/dateKey.ts';

function nextWorkingDateKey(offset = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return formatDateKey(d);
}

describe('Integration: Admin Role (Create Barbers & Barber Groups Only)', () => {
  const app = createApiApp();
  let adminToken = '';
  let clientToken = '';
  let barberToken = '';
  let yassineId = '';
  let yassineServiceId = '';

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();

    const [aRes, cRes, bRes] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: 'admin@barberly.app',
        password: 'Admin2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'atoutassem@gmail.com',
        password: 'Barberly2026!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'yassine@barberly.app',
        password: 'Barber2026!',
      }),
    ]);

    adminToken = aRes.body.data.accessToken;
    clientToken = cRes.body.data.accessToken;
    barberToken = bRes.body.data.accessToken;

    const yassine = await BarberModel.findOne({ slug: 'yassine' });
    yassineId = yassine!._id.toString();
    const svc = await ServiceModel.findOne({ barberId: yassine!._id });
    yassineServiceId = svc!._id.toString();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('blocks admin from barber queue actions, chair settings, and client bookings (403 Forbidden)', async () => {
    const dateKey = nextWorkingDateKey(2);

    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey });
    expect(bookRes.status).toBe(201);
    const aptId = bookRes.body.data.id;

    const [adminGetQueue, adminNotify, adminStart, adminCapacity, adminBook] = await Promise.all([
      request(app)
        .get(`/api/barbers/${yassineId}/queue?dateKey=${dateKey}`)
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .post(`/api/queue/${aptId}/notify`)
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .post(`/api/queue/${aptId}/start`)
        .set('Authorization', `Bearer ${adminToken}`),
      request(app)
        .patch(`/api/barbers/${yassineId}/capacity`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ maxClientsPerDay: 20 }),
      request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ barberId: yassineId, serviceId: yassineServiceId, dateKey }),
    ]);

    expect(adminGetQueue.status).toBe(403);
    expect(adminNotify.status).toBe(403);
    expect(adminStart.status).toBe(403);
    expect(adminCapacity.status).toBe(403);
    expect(adminBook.status).toBe(403);

    // Non-admins cannot access /api/admin/*
    const [clientAdminRes, barberAdminRes] = await Promise.all([
      request(app).get('/api/admin/groups').set('Authorization', `Bearer ${clientToken}`),
      request(app).get('/api/admin/groups').set('Authorization', `Bearer ${barberToken}`),
    ]);
    expect(clientAdminRes.status).toBe(403);
    expect(barberAdminRes.status).toBe(403);
  });

  it('allows admin to create a Group (Session) counting barbers and create a new Barber assigned to it', async () => {
    // 1. Create a new Group containing Yassine
    const grpRes = await request(app)
      .post('/api/admin/groups')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Evening Crew',
        description: 'Late shift studio barbers',
        barberIds: [yassineId],
      });
    expect(grpRes.status).toBe(201);
    expect(grpRes.body.data.name).toBe('Evening Crew');
    expect(grpRes.body.data.barberCount).toBe(1);
    const groupId = grpRes.body.data.id;

    // 2. Create a new Barber assigned to Evening Crew
    const createBarberRes = await request(app)
      .post('/api/admin/barbers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Karim',
        email: 'karim@barberly.app',
        password: 'Barber2026!',
        roleTitle: 'Master Barber',
        maxClientsPerDay: 18,
        groupId,
      });
    expect(createBarberRes.status).toBe(201);
    expect(createBarberRes.body.data.name).toBe('Karim');
    expect(createBarberRes.body.data.chairNumber).toBe(4);
    expect(createBarberRes.body.data.groups[0].name).toBe('Evening Crew');
    const karimId = createBarberRes.body.data.barberId;

    // 3. New Barber can immediately log in to their Barber Back-Office
    const karimLogin = await request(app).post('/api/auth/login').send({
      email: 'karim@barberly.app',
      password: 'Barber2026!',
    });
    expect(karimLogin.status).toBe(200);
    expect(karimLogin.body.data.user.role).toBe('barber');

    // 4. Group now counts 2 barbers
    const listGroupsRes = await request(app)
      .get('/api/admin/groups')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listGroupsRes.status).toBe(200);
    const eveningCrew = listGroupsRes.body.data.find((g: { id: string }) => g.id === groupId);
    expect(eveningCrew.barberCount).toBe(2);

    // 5. Admin can update group barbers (count drops to 1) & delete group
    const patchGrp = await request(app)
      .patch(`/api/admin/groups/${groupId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ barberIds: [karimId] });
    expect(patchGrp.status).toBe(200);
    expect(patchGrp.body.data.barberCount).toBe(1);

    const delGrp = await request(app)
      .delete(`/api/admin/groups/${groupId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delGrp.status).toBe(200);
    expect(delGrp.body.data.deleted).toBe(true);

    const auditLogs = await AuditLogModel.find({
      action: { $in: ['ADMIN_GROUP_CREATED', 'ADMIN_BARBER_CREATED', 'ADMIN_GROUP_UPDATED', 'ADMIN_GROUP_DELETED'] },
    });
    expect(auditLogs.length).toBeGreaterThanOrEqual(4);
  });

  it('creates Barber Shops with Algeria Wilaya & Baladia, filters GET /api/shops by location, and aggregates shop availability across barbers', async () => {
    const omar = await BarberModel.findOne({ slug: 'omar' });
    const omarId = omar!._id.toString();

    // Reject invalid wilaya/baladia
    const invalidShopRes = await request(app)
      .post('/api/admin/shops')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Invalid Shop',
        wilayaCode: '99',
        baladia: 'Nowhere',
      });
    expect(invalidShopRes.status).toBe(400);

    // Create a Barber Shop in Wilaya 19 (Sétif) -> El Eulma containing Yassine & Omar
    const createShopRes = await request(app)
      .post('/api/admin/shops')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Sétif Prestige Cut',
        description: '2-chair studio in El Eulma',
        wilayaCode: '19',
        baladia: 'El Eulma',
        barberIds: [yassineId, omarId],
      });
    expect(createShopRes.status).toBe(201);
    expect(createShopRes.body.data.wilayaCode).toBe('19');
    expect(createShopRes.body.data.wilayaName).toBe('Sétif');
    expect(createShopRes.body.data.baladia).toBe('El Eulma');
    expect(createShopRes.body.data.barberCount).toBe(2);
    const setifShopId = createShopRes.body.data.id;

    // Client filters public shops by Wilaya 19 + Baladia El Eulma
    const filteredRes = await request(app).get(
      '/api/shops?wilayaCode=19&baladia=El%20Eulma'
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.length).toBe(1);
    expect(filteredRes.body.data[0].id).toBe(setifShopId);
    expect(filteredRes.body.data[0].barbers.length).toBe(2);

    // Filtering by Wilaya 31 (Oran) excludes the Sétif shop
    const oranRes = await request(app).get('/api/shops?wilayaCode=31');
    expect(oranRes.status).toBe(200);
    expect(oranRes.body.data.some((s: { id: string }) => s.id === setifShopId)).toBe(false);

    // Close Yassine on dateKey via date override, keep Omar open
    const dateKey = nextWorkingDateKey(4);
    const yassineOverride = await request(app)
      .put(`/api/barbers/${yassineId}/date-overrides`)
      .set('Authorization', `Bearer ${barberToken}`)
      .send({
        dateOverrides: [{ dateKey, isClosed: true, reason: 'Personal day' }],
      });
    expect(yassineOverride.status).toBe(200);

    // Shop remains open on dateKey because Omar is still available!
    const availRes = await request(app).get(
      `/api/shops/${setifShopId}/availability?from=${dateKey}&days=3`
    );
    expect(availRes.status).toBe(200);
    const dayAvail = availRes.body.data.find((d: { dateKey: string }) => d.dateKey === dateKey);
    expect(dayAvail).toBeDefined();
    expect(dayAvail.isAvailable).toBe(true);
    expect(dayAvail.availableBarberIds).not.toContain(yassineId);
    expect(dayAvail.availableBarberIds).toContain(omarId);
  });
});

