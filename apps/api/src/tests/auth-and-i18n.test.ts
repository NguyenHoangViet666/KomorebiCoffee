import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { hashPassword } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

const app = createApp();

describe('Auth, RBAC, and Menu Translation Fallback', () => {
  const uniqueSuffix = Date.now();
  const customerEmail = `cust-${uniqueSuffix}@komorebi.test`;
  const staffEmail = `staff-${uniqueSuffix}@komorebi.test`;
  const adminEmail = `admin-${uniqueSuffix}@komorebi.test`;

  let catId = '';
  let itemId = '';

  beforeAll(async () => {
    const pw = await hashPassword('TestPass!123');
    await prisma.user.createMany({
      data: [
        { email: staffEmail, passwordHash: pw, name: 'Test Staff', role: 'STAFF', locale: 'vi' },
        { email: adminEmail, passwordHash: pw, name: 'Test Admin', role: 'ADMIN', locale: 'vi' },
      ],
    });

    const cat = await prisma.category.create({
      data: {
        slug: `test-cat-${uniqueSuffix}`,
        sortOrder: 99,
        translations: {
          create: [
            { locale: 'vi', name: 'Danh mục thử nghiệm' },
            { locale: 'en', name: 'Test Category EN' },
          ],
        },
      },
    });
    catId = cat.id;

    const item = await prisma.menuItem.create({
      data: {
        categoryId: cat.id,
        slug: `test-item-${uniqueSuffix}`,
        basePrice: 50000,
        tags: ['hot'],
        translations: {
          create: [{ locale: 'vi', name: 'Món chỉ có tiếng Việt', description: 'Mô tả tiếng Việt' }],
        },
      },
    });
    itemId = item.id;
  });

  afterAll(async () => {
    if (itemId) await prisma.menuItem.deleteMany({ where: { id: itemId } });
    if (catId) await prisma.category.deleteMany({ where: { id: catId } });
    await prisma.user.deleteMany({
      where: { email: { in: [customerEmail, staffEmail, adminEmail] } },
    });
  });

  it('registers a customer, sets httpOnly cookie, never returns passwordHash, and updates profile', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/auth/register').send({
      email: customerEmail,
      password: 'Password!123',
      name: 'Nguyễn Test',
      phone: '0912345678',
      locale: 'vi',
    });

    expect(reg.status).toBe(201);
    expect(reg.body.user.email).toBe(customerEmail);
    expect(reg.body.user.role).toBe('CUSTOMER');
    expect(reg.body.user.passwordHash).toBeUndefined();
    const cookies = reg.headers['set-cookie'];
    expect(Array.isArray(cookies) && cookies.some((c: string) => c.includes('HttpOnly'))).toBe(true);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(customerEmail);

    const patched = await agent.patch('/api/auth/me').send({
      locale: 'ja',
      savedAddress: '10 Lê Lợi, Q.1',
    });
    expect(patched.status).toBe(200);
    expect(patched.body.user.locale).toBe('ja');
    expect(patched.body.user.savedAddress).toBe('10 Lê Lợi, Q.1');

    await agent.post('/api/auth/logout');
    const afterLogout = await agent.get('/api/auth/me');
    expect(afterLogout.body.user).toBeNull();
  });

  it('enforces RBAC: STAFF blocked from ADMIN-only routes, ADMIN allowed', async () => {
    const staffAgent = request.agent(app);
    const staffLogin = await staffAgent.post('/api/auth/login').send({
      email: staffEmail,
      password: 'TestPass!123',
    });
    expect(staffLogin.status).toBe(200);

    const staffSettings = await staffAgent.get('/api/admin/settings');
    expect(staffSettings.status).toBe(403);
    expect(staffSettings.body.error.code).toBe('FORBIDDEN');

    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: adminEmail,
      password: 'TestPass!123',
    });
    expect(adminLogin.status).toBe(200);

    const adminSettings = await adminAgent.get('/api/admin/settings');
    expect(adminSettings.status).toBe(200);
    expect(adminSettings.body.settings.shopName).toBeDefined();
  });

  it('applies translation fallback chain (requested -> en -> vi) on GET /api/menu', async () => {
    const res = await request(app).get('/api/menu?lang=ja');
    expect(res.status).toBe(200);
    expect(res.body.locale).toBe('ja');

    const testCat = res.body.categories.find(
      (c: { slug: string }) => c.slug === `test-cat-${uniqueSuffix}`,
    );
    expect(testCat).toBeDefined();
    // Category has vi + en, not ja -> falls back to en
    expect(testCat.name).toBe('Test Category EN');
    // Item only has vi -> falls back to vi
    expect(testCat.items[0].name).toBe('Món chỉ có tiếng Việt');
  });
});
