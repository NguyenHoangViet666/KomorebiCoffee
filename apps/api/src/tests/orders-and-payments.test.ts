import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Orders pricing, status state machine, and mock payments', () => {
  const suffix = Date.now();
  const staffEmail = `ord-staff-${suffix}@komorebi.test`;
  let catId = '';
  let grpSizeId = '';
  let optSizeMId = '';
  let grpToppingId = '';
  let optToppingId = '';
  let itemId = '';
  const createdOrderIds: string[] = [];

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.create({
      data: { email: staffEmail, passwordHash: pw, name: 'Barista Staff', role: 'STAFF' },
    });

    const cat = await prisma.category.create({
      data: {
        slug: `ord-cat-${suffix}`,
        translations: { create: [{ locale: 'vi', name: 'Test Cat' }] },
      },
    });
    catId = cat.id;

    const grpSize = await prisma.optionGroup.create({
      data: {
        key: `ord-size-${suffix}`,
        selectionType: 'SINGLE',
        isRequired: true,
        minSelect: 1,
        maxSelect: 1,
        translations: { create: [{ locale: 'vi', name: 'Kích cỡ' }] },
        options: {
          create: [
            {
              key: 'm',
              priceDelta: 5000,
              isDefault: true,
              translations: { create: [{ locale: 'vi', name: 'Vừa (M)' }] },
            },
          ],
        },
      },
      include: { options: true },
    });
    grpSizeId = grpSize.id;
    optSizeMId = grpSize.options[0]!.id;

    const grpTop = await prisma.optionGroup.create({
      data: {
        key: `ord-top-${suffix}`,
        selectionType: 'MULTI',
        isRequired: false,
        minSelect: 0,
        maxSelect: 2,
        translations: { create: [{ locale: 'vi', name: 'Topping' }] },
        options: {
          create: [
            {
              key: 'cheese',
              priceDelta: 10000,
              isDefault: false,
              translations: { create: [{ locale: 'vi', name: 'Kem cheese' }] },
            },
          ],
        },
      },
      include: { options: true },
    });
    grpToppingId = grpTop.id;
    optToppingId = grpTop.options[0]!.id;

    const item = await prisma.menuItem.create({
      data: {
        categoryId: cat.id,
        slug: `ord-item-${suffix}`,
        basePrice: 50000,
        isAvailable: true,
        tags: ['iced'],
        translations: {
          create: [
            { locale: 'vi', name: 'Matcha Test', description: 'Desc' },
            { locale: 'en', name: 'Test Matcha EN', description: 'Desc EN' },
          ],
        },
        optionGroups: {
          create: [
            { optionGroupId: grpSize.id, sortOrder: 1 },
            { optionGroupId: grpTop.id, sortOrder: 2 },
          ],
        },
      },
    });
    itemId = item.id;
  });

  afterAll(async () => {
    if (createdOrderIds.length > 0) {
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    }
    if (itemId) await prisma.menuItem.deleteMany({ where: { id: itemId } });
    if (grpSizeId) await prisma.optionGroup.deleteMany({ where: { id: grpSizeId } });
    if (grpToppingId) await prisma.optionGroup.deleteMany({ where: { id: grpToppingId } });
    if (catId) await prisma.category.deleteMany({ where: { id: catId } });
    await prisma.user.deleteMany({ where: { email: staffEmail } });
  });

  it('recalculates item options, delivery fee (15,000), and free delivery (>= 200,000) server-side', async () => {
    // 1. DELIVERY below 200,000: 2 * (50,000 + 5,000 + 10,000) = 130,000 + 15,000 fee = 145,000
    const res1 = await request(app).post('/api/orders').send({
      type: 'DELIVERY',
      customerName: 'Nguyễn A',
      phone: '0912345678',
      address: '12 Lê Lợi, Q.1, TP.HCM',
      paymentMethod: 'CASH',
      locale: 'en',
      items: [
        {
          menuItemId: itemId,
          quantity: 2,
          selectedOptionIds: [optSizeMId, optToppingId],
          // Tampered client price should be ignored by schema/server
          unitPrice: 1,
        },
      ],
    });

    expect(res1.status).toBe(201);
    createdOrderIds.push(res1.body.id);
    expect(res1.body.code).toMatch(/^KMB-\d{6}-\d{3}$/);
    expect(res1.body.trackingToken).toHaveLength(32);
    expect(res1.body.order.subtotal).toBe(130000);
    expect(res1.body.order.deliveryFee).toBe(15000);
    expect(res1.body.order.total).toBe(145000);
    expect(res1.body.order.items[0].nameSnapshot).toBe('Test Matcha EN');

    // 2. DELIVERY >= 200,000: 4 * 65,000 = 260,000 -> FREE DELIVERY (0)
    const res2 = await request(app).post('/api/orders').send({
      type: 'DELIVERY',
      customerName: 'Nguyễn B',
      phone: '0912345679',
      address: '20 Đồng Khởi, Q.1, TP.HCM',
      paymentMethod: 'MOCK_CARD',
      locale: 'vi',
      items: [
        {
          menuItemId: itemId,
          quantity: 4,
          selectedOptionIds: [optSizeMId, optToppingId],
        },
      ],
    });

    expect(res2.status).toBe(201);
    createdOrderIds.push(res2.body.id);
    expect(res2.body.order.subtotal).toBe(260000);
    expect(res2.body.order.deliveryFee).toBe(0);
    expect(res2.body.order.total).toBe(260000);
  });

  it('handles mock card failure (4000...), rejects non-test card, and allows retry with 4242...', async () => {
    const createRes = await request(app).post('/api/orders').send({
      type: 'PICKUP',
      customerName: 'Trần C',
      phone: '0987654321',
      paymentMethod: 'MOCK_CARD',
      locale: 'vi',
      items: [{ menuItemId: itemId, quantity: 1, selectedOptionIds: [optSizeMId] }],
    });
    expect(createRes.status).toBe(201);
    const orderId = createRes.body.id as string;
    createdOrderIds.push(orderId);

    // Non-test card rejected
    const badCard = await request(app).post(`/api/payments/${orderId}/mock`).send({
      method: 'MOCK_CARD',
      cardNumber: '4111 1111 1111 1111',
    });
    expect(badCard.status).toBe(400);
    expect(badCard.body.error.code).toBe('ONLY_TEST_CARDS_ALLOWED');

    // Fail card -> 402 PAYMENT_FAILED, order stays PENDING + FAILED
    const failRes = await request(app).post(`/api/payments/${orderId}/mock`).send({
      method: 'MOCK_CARD',
      cardNumber: '4000 0000 0000 0002',
    });
    expect(failRes.status).toBe(402);
    expect(failRes.body.error.code).toBe('PAYMENT_FAILED');
    expect(failRes.body.order.status).toBe('PENDING');
    expect(failRes.body.order.paymentStatus).toBe('FAILED');
    expect(failRes.body.order.payments[0].providerRef).toBe('0002');

    // Retry with success card -> 200 PAID, stores only last 4 digits '4242'
    const okRes = await request(app).post(`/api/payments/${orderId}/mock`).send({
      method: 'MOCK_CARD',
      cardNumber: '4242 4242 4242 4242',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.paymentStatus).toBe('PAID');
    expect(okRes.body.order.payments[0].providerRef).toBe('4242');
  });

  it('enforces valid & invalid order status transitions and logs status history', async () => {
    const createRes = await request(app).post('/api/orders').send({
      type: 'PICKUP',
      customerName: 'Lê D',
      phone: '0933221100',
      paymentMethod: 'CASH',
      locale: 'vi',
      items: [{ menuItemId: itemId, quantity: 1, selectedOptionIds: [optSizeMId] }],
    });
    const orderId = createRes.body.id as string;
    const trackingToken = createRes.body.trackingToken as string;
    createdOrderIds.push(orderId);

    const staffAgent = request.agent(app);
    await staffAgent.post('/api/auth/login').send({ email: staffEmail, password: 'TestPass!123' });

    // Invalid jump PENDING -> READY must be rejected
    const badJump = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'READY' });
    expect(badJump.status).toBe(409);

    // Valid transition PENDING -> CONFIRMED
    const confirmed = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'CONFIRMED' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.order.status).toBe('CONFIRMED');

    // Guest cannot cancel once CONFIRMED
    const guestCancel = await request(app).post(`/api/orders/track/${trackingToken}/cancel`);
    expect(guestCancel.status).toBe(409);

    // Complete lifecycle CONFIRMED -> PREPARING -> READY -> COMPLETED
    const prep = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'PREPARING' });
    expect(prep.status).toBe(200);

    // Cannot cancel once PREPARING even as staff
    const cancelPrep = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'CANCELLED' });
    expect(cancelPrep.status).toBe(409);

    const ready = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'READY' });
    expect(ready.status).toBe(200);

    const done = await staffAgent
      .patch(`/api/admin/orders/${orderId}/status`)
      .send({ status: 'COMPLETED' });
    expect(done.status).toBe(200);
    expect(done.body.order.statusHistory.length).toBe(5);
  });
});
