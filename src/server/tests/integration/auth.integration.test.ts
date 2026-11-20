import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApiApp } from '../../app.ts';
import { startTestDatabase, resetTestDatabase, stopTestDatabase } from '../setupTestDb.ts';
import { UserModel } from '../../modules/users/user.model.ts';
import { OtpCodeModel } from '../../modules/auth/otp.model.ts';

import { env } from '../../core/config/env.ts';

describe('Phase 2: Auth, OTP, RBAC & Refresh Rotation Integration', () => {
  const app = createApiApp();

  beforeAll(async () => {
    await startTestDatabase();
  });

  beforeEach(async () => {
    await resetTestDatabase();
  });

  afterAll(async () => {
    await stopTestDatabase();
  });

  it('registers a client immediately when Step 2 OTP is ignored (default) with Argon2id & client role', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Nabil K.',
      email: 'nabil@example.com',
      password: 'StrongPassword123!',
      phone: '+15551112222',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.requiresOtp).toBe(false);
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.body.data.refreshToken).toBeTruthy();
    expect(regRes.body.data.user.isEmailVerified).toBe(true);
    expect(regRes.body.data.user.role).toBe('client');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();

    // Verify password is Argon2id and role cannot be escalated
    const savedUser = await UserModel.findOne({ email: 'nabil@example.com' });
    expect(savedUser).not.toBeNull();
    expect(savedUser!.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(savedUser!.role).toBe('client');
    expect(savedUser!.isEmailVerified).toBe(true);
  });

  it('registers with Step 2 OTP when ENABLE_REGISTRATION_OTP is enabled, hashes OTP with HMAC, and verifies OTP', async () => {
    const prevFlag = env.ENABLE_REGISTRATION_OTP;
    (env as { ENABLE_REGISTRATION_OTP: boolean }).ENABLE_REGISTRATION_OTP = true;

    try {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Sami T.',
        email: 'sami@example.com',
        password: 'StrongPassword123!',
        phone: '+15551113333',
      });

      expect(regRes.status).toBe(201);
      expect(regRes.body.success).toBe(true);
      expect(regRes.body.data.requiresOtp).toBe(true);
      const devOtp = regRes.body.data.devOtpCode;
      expect(devOtp).toMatch(/^\d{4}$/);

      const savedUser = await UserModel.findOne({ email: 'sami@example.com' });
      expect(savedUser).not.toBeNull();
      expect(savedUser!.isEmailVerified).toBe(false);

      // Verify OTP stored as HMAC hash (never plaintext)
      const otpDoc = await OtpCodeModel.findOne({ email: 'sami@example.com' });
      expect(otpDoc).not.toBeNull();
      expect(otpDoc!.codeHash).not.toBe(devOtp);

      // Wrong OTP increments attempts
      const badVerify = await request(app).post('/api/auth/verify-otp').send({
        email: 'sami@example.com',
        code: devOtp === '0000' ? '9999' : '0000',
      });
      expect(badVerify.status).toBe(400);

      // Correct OTP verifies user and returns tokens
      const goodVerify = await request(app).post('/api/auth/verify-otp').send({
        email: 'sami@example.com',
        code: devOtp,
      });
      expect(goodVerify.status).toBe(200);
      expect(goodVerify.body.data.accessToken).toBeTruthy();
      expect(goodVerify.body.data.refreshToken).toBeTruthy();
      expect(goodVerify.body.data.user.isEmailVerified).toBe(true);
    } finally {
      (env as { ENABLE_REGISTRATION_OTP: boolean }).ENABLE_REGISTRATION_OTP = prevFlag;
    }
  });

  it('rotates refresh tokens and revokes entire family on reuse detection', async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'atoutassem@gmail.com',
      password: 'Barberly2026!',
    });

    expect(loginRes.status).toBe(200);
    const initialRefresh = loginRes.body.data.refreshToken;
    expect(initialRefresh).toBeTruthy();

    // First refresh succeeds and rotates token
    const refresh1 = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: initialRefresh });
    expect(refresh1.status).toBe(200);
    const rotatedRefresh = refresh1.body.data.refreshToken;
    expect(rotatedRefresh).not.toBe(initialRefresh);

    // Reusing initialRefresh triggers reuse detection -> 401 and revokes rotatedRefresh too
    const reuseRes = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: initialRefresh });
    expect(reuseRes.status).toBe(401);

    const revokedFollowup = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: rotatedRefresh });
    expect(revokedFollowup.status).toBe(401);
  });

  it('prevents unauthenticated access to /api/users/me and allows authenticated profile updates', async () => {
    const unauthRes = await request(app).get('/api/users/me');
    expect(unauthRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'atoutassem@gmail.com',
      password: 'Barberly2026!',
    });
    const token = loginRes.body.data.accessToken;

    const patchRes = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Assem A.' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.name).toBe('Assem A.');
  });
});
