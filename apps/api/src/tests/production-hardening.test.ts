import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Pre-Production Security, Integrity & Edge-Case Hardening', () => {
  const suffix = Date.now().toString().slice(-6);
  const adminEmail = `qa-admin-${suffix}@komorebi.test`;
  const lockedEmail = `qa-locked-${suffix}@komorebi.test`;
  const pwUserEmail = `qa-pw-${suffix}@komorebi.test`;

  let catId = '';
  let itemId = '';
  const createdOrderIds: string[] = [];
  const createdVoucherIds: string[] = [];
  const createdTableIds: string[] = [];

  beforeAll(async () => {
    const pw = await hashPassword('QaPass!2026');
    await Promise.all([
      prisma.user.create({
        data: { email: adminEmail, passwordHash: pw, name: 'QA Admin', role: 'ADMIN' },
      }),
      prisma.user.create({
        data: {
          email: lockedEmail,
          passwordHash: pw,
          name: 'QA Locked',
          role: 'STAFF',
          isActive: false,
        },
      }),
      prisma.user.create({
        data: { email: pwUserEmail, passwordHash: pw, name: 'QA Pw User', role: 'CUSTOMER' },
      }),
    ]);

    const cat = await prisma.category.create({
      data: {
        slug: `qa-cat-${suffix}`,
        translations: { create: { locale: 'vi', name: 'QA Cat' } },
      },
    });
    catId = cat.id;

    const item = await prisma.menuItem.create({
      data: {
        categoryId: catId,
        slug: `qa-item-${suffix}`,
        basePrice: 80000,
        tags: ['hot'],
        translations: { create: { locale: 'vi', name: 'QA Pour Over', description: 'QA' } },
      },
    });
    itemId = item.id;
  });

  afterAll(async () => {
    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    await prisma.voucher.deleteMany({ where: { id: { in: createdVoucherIds } } });
    await prisma.diningTable.deleteMany({ where: { id: { in: createdTableIds } } });
    if (itemId) await prisma.menuItem.deleteMany({ where: { id: itemId } });
    if (catId) await prisma.category.deleteMany({ where: { id: catId } });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, lockedEmail, pwUserEmail] } },
    });
  });

  it('GET /api/health verifies live database connectivity', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('ok');
  });

  it('prevents account-status enumeration on locked users with wrong password (QA-10)', async () => {
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: lockedEmail, password: 'WrongPassword!' });
    expect(wrongPw.status).toBe(401);
    expect(wrongPw.body.error.code).toBe('INVALID_CREDENTIALS');

    const rightPw = await request(app)
      .post('/api/auth/login')
      .send({ email: lockedEmail, password: 'QaPass!2026' });
    expect(rightPw.status).toBe(403);
    expect(rightPw.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('supports authenticated password change via POST /api/auth/change-password (QA-16)', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/login').send({ email: pwUserEmail, password: 'QaPass!2026' });

    const badCurrent = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'WrongPassword!', newPassword: 'NewQaPass!2026' });
    expect(badCurrent.status).toBe(401);

    const ok = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'QaPass!2026', newPassword: 'NewQaPass!2026' });
    expect(ok.status).toBe(200);

    const loginNew = await request(app)
      .post('/api/auth/login')
      .send({ email: pwUserEmail, password: 'NewQaPass!2026' });
    expect(loginNew.status).toBe(200);
  });

  it('maps Prisma P2002->409, P2025->404, rejects unsafe imageUrl & spoofed uploads (QA-02, QA-07)', async () => {
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'QaPass!2026' });

    const dupCode = `QADUP_${suffix}`;
    const v1 = await adminAgent.post('/api/admin/vouchers').send({
      code: dupCode,
      discountType: 'FIXED',
      discountValue: 10000,
      minSubtotal: 0,
      isActive: true,
    });
    expect(v1.status).toBe(201);
    createdVoucherIds.push(v1.body.voucher.id);

    const v2 = await adminAgent.post('/api/admin/vouchers').send({
      code: dupCode,
      discountType: 'FIXED',
      discountValue: 10000,
      minSubtotal: 0,
      isActive: true,
    });
    expect(v2.status).toBe(409);

    const delMissing = await adminAgent.delete('/api/admin/vouchers/nonexistent-qa-id');
    expect(delMissing.status).toBe(404);

    const xssItem = await adminAgent.post('/api/admin/menu-items').send({
      categoryId: catId,
      slug: `qa-xss-${suffix}`,
      basePrice: 40000,
      imageUrl: 'javascript:alert(1)',
      translations: [{ locale: 'vi', name: 'XSS Test', description: '' }],
    });
    expect(xssItem.status).toBe(400);

    const corruptUpload = await adminAgent
      .post('/api/admin/uploads/image')
      .attach('image', Buffer.from('NOT_A_REAL_PNG_BYTES'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(corruptUpload.status).toBe(400);
  });

  it('refunds PAID order & restores voucher.usedCount on cancel, blocks double mark-paid & concurrent over-redemption (QA-05, QA-06, QA-08)', async () => {
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'QaPass!2026' });

    const code = `QAONE_${suffix}`;
    const vRes = await adminAgent.post('/api/admin/vouchers').send({
      code,
      discountType: 'FIXED',
      discountValue: 15000,
      minSubtotal: 50000,
      maxUses: 1,
      isActive: true,
    });
    expect(vRes.status).toBe(201);
    const voucherId = vRes.body.voucher.id as string;
    createdVoucherIds.push(voucherId);

    // Concurrent attempt to redeem a maxUses=1 voucher
    const payload = {
      type: 'PICKUP',
      customerName: 'Race Guest',
      phone: '0901234567',
      paymentMethod: 'MOCK_EWALLET',
      voucherCode: code,
      items: [{ menuItemId: itemId, quantity: 1, selectedOptionIds: [] }],
    };
    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').send(payload),
      request(app).post('/api/orders').send(payload),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 400]);

    const winner = r1.status === 201 ? r1.body : r2.body;
    createdOrderIds.push(winner.id);

    // Pay the winning order via mock e-wallet
    const payRes = await request(app)
      .post(`/api/payments/${winner.id}/mock`)
      .send({ method: 'MOCK_EWALLET' });
    expect(payRes.status).toBe(200);
    expect(payRes.body.order.paymentStatus).toBe('PAID');

    // Double mark-paid via admin must fail with 409
    const doublePaid = await adminAgent.patch(`/api/admin/orders/${winner.id}/mark-paid`);
    expect(doublePaid.status).toBe(409);

    // Guest cancels the PAID order -> must transition to REFUNDED & restore voucher usedCount to 0
    const cancelRes = await request(app).post(`/api/orders/track/${winner.trackingToken}/cancel`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.order.status).toBe('CANCELLED');
    expect(cancelRes.body.order.paymentStatus).toBe('REFUNDED');

    const updatedVoucher = await prisma.voucher.findUnique({ where: { id: voucherId } });
    expect(updatedVoucher?.usedCount).toBe(0);

    // Mark-paid on CANCELLED order must also fail with 409
    const paidCancelled = await adminAgent.patch(`/api/admin/orders/${winner.id}/mark-paid`);
    expect(paidCancelled.status).toBe(409);
  });

  it('blocks deleting a table with active orders (QA-09) and validates dates & CSV discount column (QA-11)', async () => {
    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'QaPass!2026' });

    const tblRes = await adminAgent.post('/api/admin/tables').send({
      code: `QT${suffix.slice(-3)}`,
      name: `Bàn QA ${suffix}`,
      seats: 4,
      area: 'Trong nhà',
    });
    expect(tblRes.status).toBe(201);
    const tbl = tblRes.body.table;
    createdTableIds.push(tbl.id);

    const dineOrder = await request(app).post('/api/orders').send({
      type: 'DINE_IN',
      tableQrToken: tbl.qrToken,
      paymentMethod: 'CASH',
      items: [{ menuItemId: itemId, quantity: 1, selectedOptionIds: [] }],
    });
    expect(dineOrder.status).toBe(201);
    createdOrderIds.push(dineOrder.body.id);

    // Deleting table with active PENDING order must return 409 TABLE_IN_USE
    const delBlocked = await adminAgent.delete(`/api/admin/tables/${tbl.id}`);
    expect(delBlocked.status).toBe(409);
    expect(delBlocked.body.error.code).toBe('TABLE_IN_USE');

    // Cancel order, then delete table succeeds
    await adminAgent
      .patch(`/api/admin/orders/${dineOrder.body.id}/status`)
      .send({ status: 'CANCELLED' });
    const delOk = await adminAgent.delete(`/api/admin/tables/${tbl.id}`);
    expect(delOk.status).toBe(200);

    // Invalid date on admin orders -> 400
    const badDate = await adminAgent.get('/api/admin/orders?from=not-a-date');
    expect(badDate.status).toBe(400);

    // Inverted stats dates auto-swap & CSV includes Discount column
    const invStats = await adminAgent.get('/api/admin/stats?from=2026-12-25&to=2026-12-15');
    expect(invStats.status).toBe(200);
    expect(invStats.body.range.from <= invStats.body.range.to).toBe(true);

    const csv = await adminAgent.get('/api/admin/stats/export.csv?from=2026-12-15&to=2026-12-25');
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('Voucher Code');
    expect(csv.text).toContain('Discount (VND)');
  });
});
