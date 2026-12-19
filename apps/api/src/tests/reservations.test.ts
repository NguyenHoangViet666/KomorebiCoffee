import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

function futureDateStr(daysAhead: number): string {
  const vn = new Date(Date.now() + (7 * 60 * 60 + daysAhead * 86400) * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('Reservations auto-assignment, conflict prevention, and past-time guard', () => {
  const suffix = Date.now().toString().slice(-6);
  const staffEmail = `rsv-staff-${suffix}@komorebi.test`;
  const createdTableIds: string[] = [];
  const createdResIds: string[] = [];

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.create({
      data: { email: staffEmail, passwordHash: pw, name: 'Host Staff', role: 'STAFF' },
    });

    // Ensure two specific 4-seat and 6-seat test tables exist in test DB
    const t4 = await prisma.diningTable.create({
      data: {
        code: `R4-${suffix.slice(-3)}`,
        name: 'Table R4',
        seats: 4,
        qrToken: `qr-r4-${suffix}`,
      },
    });
    const t6 = await prisma.diningTable.create({
      data: {
        code: `R6-${suffix.slice(-3)}`,
        name: 'Table R6',
        seats: 6,
        qrToken: `qr-r6-${suffix}`,
      },
    });
    createdTableIds.push(t4.id, t6.id);
  });

  afterAll(async () => {
    if (createdResIds.length > 0) {
      await prisma.reservation.deleteMany({ where: { id: { in: createdResIds } } });
    }
    if (createdTableIds.length > 0) {
      await prisma.diningTable.deleteMany({ where: { id: { in: createdTableIds } } });
    }
    await prisma.user.deleteMany({ where: { email: staffEmail } });
  });

  it('rejects past dates and past times', async () => {
    const pastDate = futureDateStr(-2);
    const res = await request(app).post('/api/reservations').send({
      date: pastDate,
      time: '10:00',
      partySize: 2,
      name: 'Guest Past',
      phone: '0912345678',
    });
    expect(res.status).toBe(400);
  });

  it('auto-assigns smallest fitting free table, never double-books, and blocks overlapping table assignment in admin', async () => {
    const targetDate = futureDateStr(5);

    // Booking 1 for 4 guests at 14:00 -> should get 4-seat table (smallest >= 4) and CONFIRMED
    const r1 = await request(app).post('/api/reservations').send({
      date: targetDate,
      time: '14:00',
      partySize: 4,
      name: 'Khách 1',
      phone: '0912345678',
    });
    expect(r1.status).toBe(201);
    createdResIds.push(r1.body.reservation.id);
    expect(r1.body.reservation.status).toBe('CONFIRMED');
    expect(r1.body.reservation.tableId).toBe(createdTableIds[0]);

    // Booking 2 for 4 guests at 14:30 (overlaps 14:00-15:30!) -> cannot get t4, auto-assigns t6!
    const r2 = await request(app).post('/api/reservations').send({
      date: targetDate,
      time: '14:30',
      partySize: 4,
      name: 'Khách 2',
      phone: '0912345679',
    });
    expect(r2.status).toBe(201);
    createdResIds.push(r2.body.reservation.id);
    expect(r2.body.reservation.status).toBe('CONFIRMED');
    expect(r2.body.reservation.tableId).toBe(createdTableIds[1]);
    expect(r2.body.reservation.tableId).not.toBe(r1.body.reservation.tableId);

    // Booking 3 for 4 guests at 15:00 (overlaps both!) -> no table free -> PENDING with tableId = null
    const r3 = await request(app).post('/api/reservations').send({
      date: targetDate,
      time: '15:00',
      partySize: 4,
      name: 'Khách 3',
      phone: '0912345670',
    });
    expect(r3.status).toBe(201);
    createdResIds.push(r3.body.reservation.id);
    expect(r3.body.reservation.status).toBe('PENDING');
    expect(r3.body.reservation.tableId).toBeNull();

    // Admin trying to force-assign Booking 3 to occupied table t4 must be rejected with 409 TABLE_TIME_CONFLICT!
    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });

    const conflictPatch = await staffAgent
      .patch(`/api/admin/reservations/${r3.body.reservation.id}`)
      .send({ tableId: createdTableIds[0], status: 'CONFIRMED' });
    expect(conflictPatch.status).toBe(409);
    expect(conflictPatch.body.error.code).toBe('TABLE_TIME_CONFLICT');

    // Guest cancels Booking 1 using cancelToken -> frees t4, then Admin can assign Booking 3 to t4!
    const cancel1 = await request(app).post(
      `/api/reservations/${r1.body.reservation.code}/cancel?token=${r1.body.reservation.cancelToken}`,
    );
    expect(cancel1.status).toBe(200);
    expect(cancel1.body.reservation.status).toBe('CANCELLED');

    const assignAfterCancel = await staffAgent
      .patch(`/api/admin/reservations/${r3.body.reservation.id}`)
      .send({ tableId: createdTableIds[0], status: 'CONFIRMED' });
    expect(assignAfterCancel.status).toBe(200);
    expect(assignAfterCancel.body.reservation.tableId).toBe(createdTableIds[0]);
  });
});
