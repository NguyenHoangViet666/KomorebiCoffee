import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Admin Revenue Statistics & RBAC (ADMIN-only)', () => {
  const suffix = Date.now().toString().slice(-6);
  const staffEmail = `stat-staff-${suffix}@komorebi.test`;
  const adminEmail = `stat-admin-${suffix}@komorebi.test`;
  const orderIds: string[] = [];

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.createMany({
      data: [
        { email: staffEmail, passwordHash: pw, name: 'Stat Staff', role: 'STAFF' },
        { email: adminEmail, passwordHash: pw, name: 'Stat Admin', role: 'ADMIN' },
      ],
    });

    const now = new Date();
    const completed = await prisma.order.create({
      data: {
        code: `KMB-ST1-${suffix}`,
        type: 'PICKUP',
        status: 'COMPLETED',
        subtotal: 120000,
        deliveryFee: 0,
        total: 120000,
        paymentMethod: 'CASH',
        paymentStatus: 'PAID',
        trackingToken: `tok-st1-${suffix}-${Date.now()}`,
        createdAt: now,
        items: {
          create: {
            nameSnapshot: 'Matcha Stat Test',
            unitPrice: 60000,
            quantity: 2,
            optionsSnapshot: [],
            lineTotal: 120000,
          },
        },
      },
    });
    const cancelled = await prisma.order.create({
      data: {
        code: `KMB-ST2-${suffix}`,
        type: 'DELIVERY',
        status: 'CANCELLED',
        subtotal: 500000,
        deliveryFee: 0,
        total: 500000,
        paymentMethod: 'CASH',
        paymentStatus: 'FAILED',
        trackingToken: `tok-st2-${suffix}-${Date.now()}`,
        createdAt: now,
      },
    });
    orderIds.push(completed.id, cancelled.id);
  });

  afterAll(async () => {
    if (orderIds.length > 0) {
      await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
    }
    await prisma.user.deleteMany({ where: { email: { in: [staffEmail, adminEmail] } } });
  });

  it('blocks STAFF from stats & CSV export and returns COMPLETED-only revenue for ADMIN', async () => {
    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });

    const staffStats = await staffAgent.get('/api/admin/stats');
    expect(staffStats.status).toBe(403);
    const staffCsv = await staffAgent.get('/api/admin/stats/export.csv');
    expect(staffCsv.status).toBe(403);

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'TestPass!123' });

    const statsRes = await adminAgent.get('/api/admin/stats');
    expect(statsRes.status).toBe(200);
    // Must include the 120,000 COMPLETED order and exclude the 500,000 CANCELLED order
    expect(statsRes.body.summary.totalRevenue).toBeGreaterThanOrEqual(120000);
    expect(statsRes.body.summary.totalRevenue).toBeLessThan(500000);
    expect(statsRes.body.heatmap).toHaveLength(7 * 15);

    const csvRes = await adminAgent.get('/api/admin/stats/export.csv');
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Date,Completed Orders,Revenue (VND)');
    expect(csvRes.text).toContain(`KMB-ST1-${suffix}`);
    expect(csvRes.text).not.toContain(`KMB-ST2-${suffix}`);
  });
});
