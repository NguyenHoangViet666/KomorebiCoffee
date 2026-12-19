import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Dining Tables, QR Regeneration, and Call-Staff Cooldown', () => {
  const suffix = Date.now().toString().slice(-6);
  const staffEmail = `tbl-staff-${suffix}@komorebi.test`;
  let tableId = '';
  let initialQr = '';

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.create({
      data: { email: staffEmail, passwordHash: pw, name: 'Floor Staff', role: 'STAFF' },
    });
  });

  afterAll(async () => {
    if (tableId) {
      await prisma.staffCall.deleteMany({ where: { tableId } });
      await prisma.diningTable.deleteMany({ where: { id: tableId } });
    }
    await prisma.user.deleteMany({ where: { email: staffEmail } });
  });

  it('creates table, fetches QR PNG, enforces 60s call-staff cooldown, and invalidates old QR on regenerate', async () => {
    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });

    const created = await staffAgent.post('/api/admin/tables').send({
      code: `QT${suffix.slice(-3)}`,
      name: 'Bàn QR Test',
      seats: 4,
      area: 'Ban công',
    });
    expect(created.status).toBe(201);
    tableId = created.body.table.id;
    initialQr = created.body.table.qrToken;

    // Fetch public table info by qrToken
    const byToken = await request(app).get(`/api/tables/by-token/${initialQr}`);
    expect(byToken.status).toBe(200);
    expect(byToken.body.table.name).toBe('Bàn QR Test');

    // QR PNG endpoint returns valid PNG
    const pngRes = await staffAgent.get(`/api/admin/tables/${tableId}/qr.png`);
    expect(pngRes.status).toBe(200);
    expect(pngRes.headers['content-type']).toContain('image/png');

    // First call-staff succeeds
    const call1 = await request(app).post(`/api/tables/by-token/${initialQr}/call-staff`);
    expect(call1.status).toBe(201);

    // Immediate second call-staff blocked by 60s cooldown
    const call2 = await request(app).post(`/api/tables/by-token/${initialQr}/call-staff`);
    expect(call2.status).toBe(429);
    expect(call2.body.error.code).toBe('STAFF_CALL_COOLDOWN');

    // Regenerate QR -> old token returns 404, new token works
    const regen = await staffAgent.post(`/api/admin/tables/${tableId}/regenerate-qr`);
    expect(regen.status).toBe(200);
    const newQr = regen.body.table.qrToken as string;
    expect(newQr).not.toBe(initialQr);

    const oldLookup = await request(app).get(`/api/tables/by-token/${initialQr}`);
    expect(oldLookup.status).toBe(404);

    const newLookup = await request(app).get(`/api/tables/by-token/${newQr}`);
    expect(newLookup.status).toBe(200);
  });
});
