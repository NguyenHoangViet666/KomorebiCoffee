import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Vouchers (validation, atomic order redemption, RBAC) & Verified-Buyer Reviews', () => {
  const suffix = Date.now().toString().slice(-6);
  const adminEmail = `vr-admin-${suffix}@komorebi.test`;
  const staffEmail = `vr-staff-${suffix}@komorebi.test`;
  const buyerEmail = `vr-buyer-${suffix}@komorebi.test`;
  const nonBuyerEmail = `vr-nonbuyer-${suffix}@komorebi.test`;

  let catId = '';
  let itemId = '';
  let buyerId = '';
  const createdVoucherIds: string[] = [];
  const createdOrderIds: string[] = [];

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    const [admin, staff, buyer, nonBuyer] = await Promise.all([
      prisma.user.create({
        data: { email: adminEmail, passwordHash: pw, name: 'VR Admin', role: 'ADMIN' },
      }),
      prisma.user.create({
        data: { email: staffEmail, passwordHash: pw, name: 'VR Staff', role: 'STAFF' },
      }),
      prisma.user.create({
        data: { email: buyerEmail, passwordHash: pw, name: 'VR Buyer', role: 'CUSTOMER' },
      }),
      prisma.user.create({
        data: { email: nonBuyerEmail, passwordHash: pw, name: 'VR NonBuyer', role: 'CUSTOMER' },
      }),
    ]);
    void admin;
    void staff;
    void nonBuyer;
    buyerId = buyer.id;

    const cat = await prisma.category.create({
      data: {
        slug: `vr-cat-${suffix}`,
        translations: { create: { locale: 'vi', name: 'VR Cat' } },
      },
    });
    catId = cat.id;

    const item = await prisma.menuItem.create({
      data: {
        categoryId: catId,
        slug: `vr-item-${suffix}`,
        basePrice: 60000,
        tags: ['hot'],
        translations: { create: { locale: 'vi', name: 'Matcha VR Test', description: 'Test' } },
      },
    });
    itemId = item.id;

    // Seed a COMPLETED order for buyer containing itemId
    const completedOrder = await prisma.order.create({
      data: {
        code: `KMB-VR-${suffix}`,
        type: 'PICKUP',
        status: 'COMPLETED',
        userId: buyerId,
        subtotal: 60000,
        deliveryFee: 0,
        total: 60000,
        paymentMethod: 'CASH',
        paymentStatus: 'PAID',
        trackingToken: `tok-vr-${suffix}-${Date.now()}`,
        items: {
          create: {
            menuItemId: itemId,
            nameSnapshot: 'Matcha VR Test',
            unitPrice: 60000,
            quantity: 1,
            optionsSnapshot: [],
            lineTotal: 60000,
          },
        },
      },
    });
    createdOrderIds.push(completedOrder.id);
  });

  afterAll(async () => {
    await prisma.review.deleteMany({ where: { menuItemId: itemId } });
    await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    await prisma.voucher.deleteMany({ where: { id: { in: createdVoucherIds } } });
    if (itemId) await prisma.menuItem.deleteMany({ where: { id: itemId } });
    if (catId) await prisma.category.deleteMany({ where: { id: catId } });
    await prisma.user.deleteMany({
      where: { email: { in: [adminEmail, staffEmail, buyerEmail, nonBuyerEmail] } },
    });
  });

  it('enforces ADMIN-only RBAC on vouchers, validates caps/expiry, and consumes maxUses atomically', async () => {
    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });
    const staffBlocked = await staffAgent.get('/api/admin/vouchers');
    expect(staffBlocked.status).toBe(403);

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({ email: adminEmail, password: 'TestPass!123' });

    const codeActive = `VR10_${suffix}`;
    const createRes = await adminAgent.post('/api/admin/vouchers').send({
      code: codeActive,
      description: '10% cap 15k, 1 use',
      discountType: 'PERCENT',
      discountValue: 10,
      minSubtotal: 100000,
      maxDiscount: 15000,
      maxUses: 1,
      isActive: true,
    });
    expect(createRes.status).toBe(201);
    createdVoucherIds.push(createRes.body.voucher.id);

    // Below minSubtotal rejected
    const minFail = await request(app)
      .post('/api/vouchers/validate')
      .send({ code: codeActive, subtotal: 60000 });
    expect(minFail.status).toBe(400);
    expect(minFail.body.error.code).toBe('VOUCHER_MIN_SUBTOTAL');

    // Above minSubtotal capped at maxDiscount = 15,000
    const capOk = await request(app)
      .post('/api/vouchers/validate')
      .send({ code: codeActive, subtotal: 240000 });
    expect(capOk.status).toBe(200);
    expect(capOk.body.discountAmount).toBe(15000);

    // Expired voucher rejected
    const expiredCode = `VREXP_${suffix}`;
    const expRes = await adminAgent.post('/api/admin/vouchers').send({
      code: expiredCode,
      discountType: 'FIXED',
      discountValue: 10000,
      minSubtotal: 0,
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
      isActive: true,
    });
    expect(expRes.status).toBe(201);
    createdVoucherIds.push(expRes.body.voucher.id);

    const expCheck = await request(app)
      .post('/api/vouchers/validate')
      .send({ code: expiredCode, subtotal: 120000 });
    expect(expCheck.status).toBe(400);
    expect(expCheck.body.error.code).toBe('VOUCHER_EXPIRED');

    // Create order redeeming single-use voucher (qty 3 x 60,000 = 180,000 -> 15,000 off -> total 165,000)
    const orderRes = await request(app)
      .post('/api/orders')
      .send({
        type: 'PICKUP',
        customerName: 'Voucher Guest',
        phone: '0901234567',
        paymentMethod: 'CASH',
        voucherCode: codeActive,
        items: [{ menuItemId: itemId, quantity: 3, selectedOptionIds: [] }],
      });
    expect(orderRes.status).toBe(201);
    createdOrderIds.push(orderRes.body.order.id);
    expect(orderRes.body.order.subtotal).toBe(180000);
    expect(orderRes.body.order.discountAmount).toBe(15000);
    expect(orderRes.body.order.voucherCode).toBe(codeActive);
    expect(orderRes.body.order.total).toBe(165000);

    // Second redemption must fail with VOUCHER_EXHAUSTED
    const secondRes = await request(app)
      .post('/api/orders')
      .send({
        type: 'PICKUP',
        customerName: 'Second Guest',
        phone: '0901234568',
        paymentMethod: 'CASH',
        voucherCode: codeActive,
        items: [{ menuItemId: itemId, quantity: 2, selectedOptionIds: [] }],
      });
    expect(secondRes.status).toBe(400);
    expect(secondRes.body.error.code).toBe('VOUCHER_EXHAUSTED');
  });

  it('allows only customers with a COMPLETED order containing the item to post reviews', async () => {
    const nonBuyerAgent = request.agent(app);
    await nonBuyerAgent
      .post('/api/auth/login')
      .send({ email: nonBuyerEmail, password: 'TestPass!123' });

    const forbidden = await nonBuyerAgent
      .post(`/api/menu/items/${itemId}/reviews`)
      .send({ rating: 5, comment: 'Never bought this' });
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('REVIEW_REQUIRES_COMPLETED_ORDER');

    const buyerAgent = request.agent(app);
    await buyerAgent.post('/api/auth/login').send({ email: buyerEmail, password: 'TestPass!123' });

    const ok = await buyerAgent
      .post(`/api/menu/items/${itemId}/reviews`)
      .send({ rating: 5, comment: 'Silky ceremonial Uji matcha!' });
    expect(ok.status).toBe(201);
    expect(ok.body.review.rating).toBe(5);

    const listRes = await buyerAgent.get(`/api/menu/items/${itemId}/reviews`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.totalCount).toBe(1);
    expect(listRes.body.averageRating).toBe(5);
    expect(listRes.body.canReview).toBe(true);
    expect(listRes.body.hasReviewed).toBe(true);
  });
});
