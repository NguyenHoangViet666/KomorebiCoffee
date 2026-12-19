import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Staff Management RBAC and /api/me customer history', () => {
  const suffix = Date.now().toString().slice(-6);
  const adminEmail = `m8-admin-${suffix}@komorebi.test`;
  const staffEmail = `m8-staff-${suffix}@komorebi.test`;
  const newStaffEmail = `m8-newstaff-${suffix}@komorebi.test`;
  const customerEmail = `m8-cust-${suffix}@komorebi.test`;

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.createMany({
      data: [
        { email: adminEmail, passwordHash: pw, name: 'M8 Admin', role: 'ADMIN' },
        { email: staffEmail, passwordHash: pw, name: 'M8 Staff', role: 'STAFF' },
        { email: customerEmail, passwordHash: pw, name: 'M8 Customer', role: 'CUSTOMER' },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, staffEmail, newStaffEmail, customerEmail] } },
    });
  });

  it('blocks STAFF from /api/admin/staff and lets ADMIN create and lock a staff account', async () => {
    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });

    expect((await staffAgent.get('/api/admin/staff')).status).toBe(403);
    expect(
      (
        await staffAgent.post('/api/admin/staff').send({
          email: newStaffEmail,
          password: 'NewStaff!123',
          name: 'Blocked Staff',
          role: 'STAFF',
        })
      ).status,
    ).toBe(403);

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'TestPass!123' });

    const created = await adminAgent.post('/api/admin/staff').send({
      email: newStaffEmail,
      password: 'NewStaff!123',
      name: 'Barista Baru',
      role: 'STAFF',
    });
    expect(created.status).toBe(201);
    expect(created.body.staff.passwordHash).toBeUndefined();
    const newId = created.body.staff.id as string;

    // Lock the staff account
    const locked = await adminAgent
      .patch(`/api/admin/staff/${newId}`)
      .send({ isActive: false });
    expect(locked.status).toBe(200);
    expect(locked.body.staff.isActive).toBe(false);

    // Locked account cannot log in
    const loginAttempt = await request(app)
      .post('/api/auth/login')
      .send({ email: newStaffEmail, password: 'NewStaff!123' });
    expect(loginAttempt.status).toBe(403);
    expect(loginAttempt.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('serves authenticated customer history on /api/me/orders and /api/me/reservations', async () => {
    expect((await request(app).get('/api/me/orders')).status).toBe(401);

    const custAgent = request.agent(app);
    await custAgent.post('/api/auth/login').send({ email: customerEmail, password: 'TestPass!123' });

    const ordersRes = await custAgent.get('/api/me/orders');
    expect(ordersRes.status).toBe(200);
    expect(Array.isArray(ordersRes.body.orders)).toBe(true);

    const rsvRes = await custAgent.get('/api/me/reservations');
    expect(rsvRes.status).toBe(200);
    expect(Array.isArray(rsvRes.body.reservations)).toBe(true);
  });
});
