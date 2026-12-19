import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  type OrderStatus,
  type OrderType,
  type PaymentMethod,
  type PaymentStatus,
  type ReservationStatus,
} from '@prisma/client';
import {
  DEFAULT_DELIVERY_FEE,
  DEFAULT_FREE_DELIVERY_THRESHOLD,
  DEFAULT_RESERVATION_DURATION_MIN,
  SUPPORTED_LOCALES,
  type ShopSettings,
} from '@komorebi/shared';
import { SEED_CATEGORIES, SEED_OPTION_GROUPS } from './seed-catalog-categories.js';
import { SEED_DRINK_ITEMS } from './seed-catalog-drinks.js';
import { SEED_FOOD_ITEMS } from './seed-catalog-food.js';
import { ensureSeedImages, seedImageUrl } from './seed-images.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

// Deterministic PRNG (Mulberry32) so 90-day historical orders are reproducible across runs
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicToken(label: string, length = 32): string {
  return crypto.createHash('sha256').update(`komorebi-seed:${label}`).digest('hex').slice(0, length);
}

function formatCodeDate(date: Date): string {
  const vnDate = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const yy = String(vnDate.getUTCFullYear()).slice(-2);
  const mm = String(vnDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vnDate.getUTCDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

/**
 * Construct a Date representing wall-clock time in Asia/Ho_Chi_Minh (UTC+7).
 */
function vnWallClock(year: number, monthIndex: number, day: number, hour: number, minute: number): Date {
  return new Date(Date.UTC(year, monthIndex, day, hour - 7, minute, 0, 0));
}

async function seedUsers() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@komorebi.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'KomorebiAdmin!2026';
  const staffEmail = process.env.SEED_STAFF_EMAIL || 'staff@komorebi.local';
  const staffPassword = process.env.SEED_STAFF_PASSWORD || 'KomorebiStaff!2026';
  const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'KomorebiGuest!2026';

  const [adminHash, staffHash, customerHash] = await Promise.all([
    bcrypt.hash(adminPassword, 10),
    bcrypt.hash(staffPassword, 10),
    bcrypt.hash(customerPassword, 10),
  ]);

  const users = [
    {
      email: adminEmail.toLowerCase(),
      passwordHash: adminHash,
      name: 'Kenji Takahashi (Admin)',
      phone: '0901234567',
      role: 'ADMIN' as const,
      locale: 'vi',
      savedAddress: '42 Lý Tự Trọng, Q.1, TP. Hồ Chí Minh',
    },
    {
      email: staffEmail.toLowerCase(),
      passwordHash: staffHash,
      name: 'Linh Nguyễn (Barista)',
      phone: '0902345678',
      role: 'STAFF' as const,
      locale: 'vi',
      savedAddress: '18 Lê Thánh Tôn, Q.1, TP. Hồ Chí Minh',
    },
    {
      email: 'minh@komorebi.local',
      passwordHash: customerHash,
      name: 'Trần Quang Minh',
      phone: '0918456789',
      role: 'CUSTOMER' as const,
      locale: 'vi',
      savedAddress: '125 Hai Bà Trưng, Phường Bến Nghé, Quận 1, TP. HCM',
    },
    {
      email: 'hana@komorebi.local',
      passwordHash: customerHash,
      name: 'Hana Sato',
      phone: '0938765432',
      role: 'CUSTOMER' as const,
      locale: 'ja',
      savedAddress: '88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. HCM',
    },
  ];

  const created = [];
  for (const u of users) {
    const record = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        phone: u.phone,
        role: u.role,
        locale: u.locale,
        savedAddress: u.savedAddress,
        isActive: true,
      },
      create: {
        ...u,
        isActive: true,
      },
    });
    created.push(record);
  }
  return created;
}

async function seedSettings() {
  const defaultHours = { open: '07:00', close: '22:00', closed: false };
  const shopSettings: ShopSettings = {
    shopName: 'Komorebi Coffee',
    address: '42 Lý Tự Trọng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    phone: '028 3824 0918',
    openingHours: {
      mon: defaultHours,
      tue: defaultHours,
      wed: defaultHours,
      thu: defaultHours,
      fri: defaultHours,
      sat: defaultHours,
      sun: defaultHours,
    },
    deliveryFee: DEFAULT_DELIVERY_FEE,
    freeDeliveryThreshold: DEFAULT_FREE_DELIVERY_THRESHOLD,
    forceOpen: true,
  };

  await prisma.setting.upsert({
    where: { key: 'shop' },
    update: {},
    create: {
      key: 'shop',
      value: shopSettings,
    },
  });
}

async function seedCatalog() {
  // 1. Categories + 7-language translations
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { sortOrder: cat.sortOrder, isActive: true },
      create: { slug: cat.slug, sortOrder: cat.sortOrder, isActive: true },
    });
    categoryMap.set(cat.slug, record.id);

    for (const locale of SUPPORTED_LOCALES) {
      await prisma.categoryTranslation.upsert({
        where: { categoryId_locale: { categoryId: record.id, locale } },
        update: { name: cat.names[locale] },
        create: { categoryId: record.id, locale, name: cat.names[locale] },
      });
    }
  }

  // 2. Option groups + options + 7-language translations
  const optionGroupMap = new Map<string, string>();
  for (const grp of SEED_OPTION_GROUPS) {
    const groupRec = await prisma.optionGroup.upsert({
      where: { key: grp.key },
      update: {
        selectionType: grp.selectionType,
        isRequired: grp.isRequired,
        minSelect: grp.minSelect,
        maxSelect: grp.maxSelect,
        sortOrder: grp.sortOrder,
      },
      create: {
        key: grp.key,
        selectionType: grp.selectionType,
        isRequired: grp.isRequired,
        minSelect: grp.minSelect,
        maxSelect: grp.maxSelect,
        sortOrder: grp.sortOrder,
      },
    });
    optionGroupMap.set(grp.key, groupRec.id);

    for (const locale of SUPPORTED_LOCALES) {
      await prisma.optionGroupTranslation.upsert({
        where: { optionGroupId_locale: { optionGroupId: groupRec.id, locale } },
        update: { name: grp.names[locale] },
        create: { optionGroupId: groupRec.id, locale, name: grp.names[locale] },
      });
    }

    for (const opt of grp.options) {
      const optRec = await prisma.option.upsert({
        where: { optionGroupId_key: { optionGroupId: groupRec.id, key: opt.key } },
        update: {
          priceDelta: opt.priceDelta,
          isDefault: opt.isDefault,
          sortOrder: opt.sortOrder,
        },
        create: {
          optionGroupId: groupRec.id,
          key: opt.key,
          priceDelta: opt.priceDelta,
          isDefault: opt.isDefault,
          sortOrder: opt.sortOrder,
        },
      });

      for (const locale of SUPPORTED_LOCALES) {
        await prisma.optionTranslation.upsert({
          where: { optionId_locale: { optionId: optRec.id, locale } },
          update: { name: opt.names[locale] },
          create: { optionId: optRec.id, locale, name: opt.names[locale] },
        });
      }
    }
  }

  // 3. Menu items (42 items) + 7-language translations + option group mappings
  const allItems = [...SEED_DRINK_ITEMS, ...SEED_FOOD_ITEMS];
  const seededMenuItems: Array<{
    id: string;
    slug: string;
    basePrice: number;
    viName: string;
    isAvailable: boolean;
  }> = [];

  for (const item of allItems) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const record = await prisma.menuItem.upsert({
      where: { slug: item.slug },
      update: {
        categoryId,
        basePrice: item.basePrice,
        imageUrl: seedImageUrl(item.imageKey),
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
        tags: item.tags,
      },
      create: {
        categoryId,
        slug: item.slug,
        basePrice: item.basePrice,
        imageUrl: seedImageUrl(item.imageKey),
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
        tags: item.tags,
      },
    });

    for (const locale of SUPPORTED_LOCALES) {
      const tr = item.translations[locale];
      await prisma.menuItemTranslation.upsert({
        where: { menuItemId_locale: { menuItemId: record.id, locale } },
        update: { name: tr.name, description: tr.description },
        create: { menuItemId: record.id, locale, name: tr.name, description: tr.description },
      });
    }

    for (let idx = 0; idx < item.optionGroupKeys.length; idx += 1) {
      const grpKey = item.optionGroupKeys[idx];
      if (!grpKey) continue;
      const optionGroupId = optionGroupMap.get(grpKey);
      if (!optionGroupId) continue;
      await prisma.menuItemOptionGroup.upsert({
        where: { menuItemId_optionGroupId: { menuItemId: record.id, optionGroupId } },
        update: { sortOrder: idx + 1 },
        create: { menuItemId: record.id, optionGroupId, sortOrder: idx + 1 },
      });
    }

    seededMenuItems.push({
      id: record.id,
      slug: record.slug,
      basePrice: record.basePrice,
      viName: item.translations.vi.name,
      isAvailable: record.isAvailable,
    });
  }

  return seededMenuItems;
}

async function seedTables() {
  const tableSpecs = [
    { code: 'T01', name: 'Bàn 01', seats: 2, area: 'Quầy bar' },
    { code: 'T02', name: 'Bàn 02', seats: 2, area: 'Quầy bar' },
    { code: 'T03', name: 'Bàn 03', seats: 2, area: 'Trong nhà' },
    { code: 'T04', name: 'Bàn 04', seats: 2, area: 'Trong nhà' },
    { code: 'T05', name: 'Bàn 05', seats: 4, area: 'Trong nhà' },
    { code: 'T06', name: 'Bàn 06', seats: 4, area: 'Trong nhà' },
    { code: 'T07', name: 'Bàn 07', seats: 4, area: 'Trong nhà' },
    { code: 'T08', name: 'Bàn 08', seats: 6, area: 'Trong nhà' },
    { code: 'T09', name: 'Bàn 09', seats: 2, area: 'Ban công' },
    { code: 'T10', name: 'Bàn 10', seats: 4, area: 'Ban công' },
    { code: 'T11', name: 'Bàn 11', seats: 4, area: 'Ban công' },
    { code: 'T12', name: 'Bàn 12', seats: 6, area: 'Ban công' },
  ];

  const tables = [];
  for (const t of tableSpecs) {
    const rec = await prisma.diningTable.upsert({
      where: { code: t.code },
      update: { name: t.name, seats: t.seats, area: t.area, isActive: true },
      create: {
        code: t.code,
        name: t.name,
        seats: t.seats,
        area: t.area,
        qrToken: `kmb-${t.code.toLowerCase()}-${deterministicToken(`table-${t.code}`, 12)}`,
        isActive: true,
      },
    });
    tables.push(rec);
  }
  return tables;
}

async function seedHistoricalAndLiveOrders(
  menuItems: Array<{ id: string; slug: string; basePrice: number; viName: string; isAvailable: boolean }>,
  tables: Array<{ id: string; code: string }>,
  customerIds: string[],
  staffId: string,
) {
  // Check idempotency: if seeded historical orders already exist (>= 1500), skip regenerating
  const existingOrderCount = await prisma.order.count();
  if (existingOrderCount >= 1500) {
    console.log(`[seed] ${existingOrderCount} orders already exist, skipping historical order generation.`);
    return;
  }

  const availableItems = menuItems.filter((m) => m.isAvailable);
  const rng = createRng(20261219);

  // Weighted peak hour distribution (7-9h morning rush, 14-16h afternoon rush)
  const hourWeights: Array<[number, number]> = [
    [7, 14],
    [8, 18],
    [9, 12],
    [10, 6],
    [11, 5],
    [12, 4],
    [13, 6],
    [14, 14],
    [15, 16],
    [16, 11],
    [17, 6],
    [18, 5],
    [19, 5],
    [20, 4],
    [21, 2],
  ];
  const totalHourWeight = hourWeights.reduce((acc, [, w]) => acc + w, 0);
  const pickHour = () => {
    let r = rng() * totalHourWeight;
    for (const [h, w] of hourWeights) {
      r -= w;
      if (r <= 0) return h;
    }
    return 9;
  };

  const guestNames = [
    'Nguyễn Minh Anh',
    'Lê Hoàng Phúc',
    'Phạm Thảo Vy',
    'Trần Đức Duy',
    'Võ Ngọc Hân',
    'Đặng Gia Bảo',
    'Bùi Thanh Trúc',
    'Hoàng Nhật Nam',
    'Yuki Tanaka',
    'David Miller',
    'Kim Ji-hoon',
    'Sophie Weber',
  ];

  const nowVn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const baseYear = nowVn.getUTCFullYear();
  const baseMonth = nowVn.getUTCMonth();
  const baseDay = nowVn.getUTCDate();

  const ordersToInsert: Array<{
    id: string;
    code: string;
    type: OrderType;
    status: OrderStatus;
    userId: string | null;
    tableId: string | null;
    customerName: string | null;
    phone: string | null;
    address: string | null;
    note: string | null;
    subtotal: number;
    deliveryFee: number;
    total: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    trackingToken: string;
    locale: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const orderItemsToInsert: Array<{
    id: string;
    orderId: string;
    menuItemId: string;
    nameSnapshot: string;
    unitPrice: number;
    quantity: number;
    optionsSnapshot: Array<{ group: string; name: string; priceDelta: number }>;
    lineTotal: number;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const paymentsToInsert: Array<{
    id: string;
    orderId: string;
    method: PaymentMethod;
    amount: number;
    status: PaymentStatus;
    providerRef: string | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  const historyToInsert: Array<{
    id: string;
    orderId: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    changedByUserId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }> = [];

  let orderCounter = 0;

  // Generate 90 days of historical orders (daysAgo = 90 down to 1)
  for (let daysAgo = 90; daysAgo >= 1; daysAgo -= 1) {
    const dayDate = new Date(Date.UTC(baseYear, baseMonth, baseDay - daysAgo));
    const y = dayDate.getUTCFullYear();
    const m = dayDate.getUTCMonth();
    const d = dayDate.getUTCDate();
    const dow = dayDate.getUTCDay(); // 0=Sun, 6=Sat
    const isWeekend = dow === 0 || dow === 6;

    // 15-35 on weekdays, 35-58 on weekends
    const count = isWeekend
      ? 35 + Math.floor(rng() * 24)
      : 16 + Math.floor(rng() * 19);

    const codePrefix = formatCodeDate(vnWallClock(y, m, d, 12, 0));

    for (let seq = 1; seq <= count; seq += 1) {
      orderCounter += 1;
      const hour = pickHour();
      const minute = Math.floor(rng() * 60);
      const createdAt = vnWallClock(y, m, d, hour, minute);
      const completedAt = new Date(createdAt.getTime() + (12 + Math.floor(rng() * 18)) * 60 * 1000);

      const typeRoll = rng();
      const type: OrderType =
        typeRoll < 0.44 ? 'DINE_IN' : typeRoll < 0.76 ? 'PICKUP' : 'DELIVERY';

      const isCancelled = rng() < 0.055;
      const status: OrderStatus = isCancelled ? 'CANCELLED' : 'COMPLETED';

      const methodRoll = rng();
      const paymentMethod: PaymentMethod =
        methodRoll < 0.42 ? 'MOCK_CARD' : methodRoll < 0.74 ? 'MOCK_EWALLET' : 'CASH';
      const paymentStatus: PaymentStatus = isCancelled ? 'FAILED' : 'PAID';

      const table = type === 'DINE_IN' ? tables[Math.floor(rng() * tables.length)] : undefined;
      const attachedUser = rng() < 0.25 ? customerIds[Math.floor(rng() * customerIds.length)] ?? null : null;
      const guestName = guestNames[Math.floor(rng() * guestNames.length)] ?? 'Khách Komorebi';

      // Pick 1..4 items with popularity bias toward first 15 items
      const itemCount = 1 + Math.floor(rng() * 3) + (rng() < 0.22 ? 1 : 0);
      const orderId = `seed-ord-${String(orderCounter).padStart(5, '0')}`;
      let subtotal = 0;

      for (let k = 0; k < itemCount; k += 1) {
        const bias = rng() < 0.55 ? Math.floor(rng() * Math.min(16, availableItems.length)) : Math.floor(rng() * availableItems.length);
        const mi = availableItems[bias] ?? availableItems[0]!;
        const qty = rng() < 0.8 ? 1 : 2;
        const sizeDelta = rng() < 0.5 ? 0 : rng() < 0.8 ? 5000 : 10000;
        const oatDelta = rng() < 0.2 ? 10000 : 0;
        const unitPrice = mi.basePrice + sizeDelta + oatDelta;
        const lineTotal = unitPrice * qty;
        subtotal += lineTotal;

        const opts: Array<{ group: string; name: string; priceDelta: number }> = [];
        if (sizeDelta === 5000) opts.push({ group: 'Kích cỡ', name: 'Vừa (M)', priceDelta: 5000 });
        if (sizeDelta === 10000) opts.push({ group: 'Kích cỡ', name: 'Lớn (L)', priceDelta: 10000 });
        if (oatDelta > 0) opts.push({ group: 'Loại sữa', name: 'Sữa yến mạch Oatside', priceDelta: 10000 });

        orderItemsToInsert.push({
          id: `${orderId}-it-${k + 1}`,
          orderId,
          menuItemId: mi.id,
          nameSnapshot: mi.viName,
          unitPrice,
          quantity: qty,
          optionsSnapshot: opts,
          lineTotal,
          createdAt,
          updatedAt: completedAt,
        });
      }

      const deliveryFee =
        type === 'DELIVERY' && subtotal < DEFAULT_FREE_DELIVERY_THRESHOLD ? DEFAULT_DELIVERY_FEE : 0;
      const total = subtotal + deliveryFee;
      const code = `KMB-${codePrefix}-${String(seq).padStart(3, '0')}`;

      ordersToInsert.push({
        id: orderId,
        code,
        type,
        status,
        userId: attachedUser,
        tableId: table?.id ?? null,
        customerName: type === 'DINE_IN' ? `Khách ${table?.code ?? ''}` : guestName,
        phone: type === 'DINE_IN' ? null : `09${String(10000000 + ((orderCounter * 7919) % 89999999))}`,
        address: type === 'DELIVERY' ? `${12 + (orderCounter % 180)} Nguyễn Huệ, Quận 1, TP. HCM` : null,
        note: null,
        subtotal,
        deliveryFee,
        total,
        paymentMethod,
        paymentStatus,
        trackingToken: deterministicToken(`order-${code}`, 32),
        locale: 'vi',
        createdAt,
        updatedAt: completedAt,
      });

      paymentsToInsert.push({
        id: `${orderId}-pay`,
        orderId,
        method: paymentMethod,
        amount: total,
        status: paymentStatus,
        providerRef:
          paymentMethod === 'MOCK_CARD'
            ? isCancelled
              ? '0002'
              : '4242'
            : paymentMethod === 'MOCK_EWALLET'
              ? `KOMOREBI-DEMO-${code}`
              : 'CASH',
        createdAt,
        updatedAt: completedAt,
      });

      historyToInsert.push({
        id: `${orderId}-h1`,
        orderId,
        fromStatus: null,
        toStatus: 'PENDING',
        changedByUserId: null,
        createdAt,
        updatedAt: createdAt,
      });
      historyToInsert.push({
        id: `${orderId}-h2`,
        orderId,
        fromStatus: 'PENDING',
        toStatus: status,
        changedByUserId: staffId,
        createdAt: completedAt,
        updatedAt: completedAt,
      });
    }
  }

  // Batch insert in chunks to keep RAM low
  const chunkInsert = async <T>(arr: T[], size: number, fn: (slice: T[]) => Promise<unknown>) => {
    for (let i = 0; i < arr.length; i += size) {
      await fn(arr.slice(i, i + size));
    }
  };

  await chunkInsert(ordersToInsert, 400, (data) =>
    prisma.order.createMany({ data, skipDuplicates: true }),
  );
  await chunkInsert(orderItemsToInsert, 600, (data) =>
    prisma.orderItem.createMany({ data, skipDuplicates: true }),
  );
  await chunkInsert(paymentsToInsert, 500, (data) =>
    prisma.payment.createMany({ data, skipDuplicates: true }),
  );
  await chunkInsert(historyToInsert, 600, (data) =>
    prisma.orderStatusHistory.createMany({ data, skipDuplicates: true }),
  );

  // Also seed 5 live orders for TODAY across statuses so Kanban & Dashboard look vibrant immediately
  const todayCodePrefix = formatCodeDate(new Date());
  const liveSpecs: Array<{
    seq: number;
    type: OrderType;
    status: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    tableIndex?: number;
    customerName: string;
    phone?: string;
    address?: string;
    userId?: string;
    itemIndices: number[];
  }> = [
    {
      seq: 1,
      type: 'PICKUP',
      status: 'PENDING',
      paymentMethod: 'MOCK_CARD',
      paymentStatus: 'PAID',
      customerName: 'Trần Quang Minh',
      phone: '0918456789',
      userId: customerIds[0],
      itemIndices: [0, 14],
    },
    {
      seq: 2,
      type: 'DINE_IN',
      status: 'CONFIRMED',
      paymentMethod: 'CASH',
      paymentStatus: 'UNPAID',
      tableIndex: 4, // T05
      customerName: 'Bàn 05',
      itemIndices: [15, 29],
    },
    {
      seq: 3,
      type: 'DELIVERY',
      status: 'PREPARING',
      paymentMethod: 'MOCK_EWALLET',
      paymentStatus: 'PAID',
      customerName: 'Hana Sato',
      phone: '0938765432',
      address: '88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP. HCM',
      userId: customerIds[1],
      itemIndices: [16, 30, 31],
    },
    {
      seq: 4,
      type: 'PICKUP',
      status: 'READY',
      paymentMethod: 'CASH',
      paymentStatus: 'UNPAID',
      customerName: 'Lê Thanh Tú',
      phone: '0909888777',
      itemIndices: [3, 35],
    },
    {
      seq: 5,
      type: 'DINE_IN',
      status: 'COMPLETED',
      paymentMethod: 'MOCK_CARD',
      paymentStatus: 'PAID',
      tableIndex: 2, // T03
      customerName: 'Bàn 03',
      itemIndices: [8, 15],
    },
  ];

  for (const spec of liveSpecs) {
    const code = `KMB-${todayCodePrefix}-${String(spec.seq).padStart(3, '0')}`;
    const exists = await prisma.order.findUnique({ where: { code } });
    if (exists) continue;

    const chosen = spec.itemIndices.map((idx) => availableItems[idx % availableItems.length]!);
    const subtotal = chosen.reduce((sum, item) => sum + item.basePrice, 0);
    const deliveryFee =
      spec.type === 'DELIVERY' && subtotal < DEFAULT_FREE_DELIVERY_THRESHOLD
        ? DEFAULT_DELIVERY_FEE
        : 0;
    const total = subtotal + deliveryFee;
    const table = spec.tableIndex !== undefined ? tables[spec.tableIndex] : undefined;

    await prisma.order.create({
      data: {
        code,
        type: spec.type,
        status: spec.status,
        userId: spec.userId ?? null,
        tableId: table?.id ?? null,
        customerName: spec.customerName,
        phone: spec.phone ?? null,
        address: spec.address ?? null,
        subtotal,
        deliveryFee,
        total,
        paymentMethod: spec.paymentMethod,
        paymentStatus: spec.paymentStatus,
        trackingToken: deterministicToken(`live-${code}`, 32),
        locale: 'vi',
        items: {
          create: chosen.map((mi) => ({
            menuItemId: mi.id,
            nameSnapshot: mi.viName,
            unitPrice: mi.basePrice,
            quantity: 1,
            optionsSnapshot: [],
            lineTotal: mi.basePrice,
          })),
        },
        payments: {
          create: {
            method: spec.paymentMethod,
            amount: total,
            status: spec.paymentStatus,
            providerRef:
              spec.paymentMethod === 'MOCK_CARD'
                ? '4242'
                : spec.paymentMethod === 'MOCK_EWALLET'
                  ? `KOMOREBI-DEMO-${code}`
                  : 'CASH',
          },
        },
        statusHistory: {
          create: [
            { fromStatus: null, toStatus: 'PENDING', changedByUserId: null },
            ...(spec.status !== 'PENDING'
              ? [{ fromStatus: 'PENDING' as const, toStatus: spec.status, changedByUserId: staffId }]
              : []),
          ],
        },
      },
    });
  }

  console.log(`[seed] Created ${ordersToInsert.length} historical orders + ${liveSpecs.length} today orders.`);
}

async function seedReservations(
  tables: Array<{ id: string; code: string; seats: number }>,
  customerIds: string[],
) {
  const nowVn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = nowVn.getUTCFullYear();
  const m = nowVn.getUTCMonth();
  const d = nowVn.getUTCDate();

  const specs: Array<{
    code: string;
    dayOffset: number;
    hour: number;
    minute: number;
    partySize: number;
    tableCode: string;
    name: string;
    phone: string;
    email?: string;
    status: ReservationStatus;
    userId?: string;
    note?: string;
  }> = [
    {
      code: 'RSV-SEED-001',
      dayOffset: 0,
      hour: 9,
      minute: 0,
      partySize: 2,
      tableCode: 'T03',
      name: 'Trần Quang Minh',
      phone: '0918456789',
      email: 'minh@komorebi.local',
      status: 'CONFIRMED',
      userId: customerIds[0],
      note: 'Ngồi gần cửa sổ có nắng sáng',
    },
    {
      code: 'RSV-SEED-002',
      dayOffset: 0,
      hour: 14,
      minute: 30,
      partySize: 4,
      tableCode: 'T05',
      name: 'Hana Sato',
      phone: '0938765432',
      email: 'hana@komorebi.local',
      status: 'CONFIRMED',
      userId: customerIds[1],
      note: 'Họp nhóm nhẹ',
    },
    {
      code: 'RSV-SEED-003',
      dayOffset: 0,
      hour: 18,
      minute: 0,
      partySize: 6,
      tableCode: 'T08',
      name: 'Phạm Hoàng Lan',
      phone: '0907654321',
      status: 'CONFIRMED',
    },
    {
      code: 'RSV-SEED-004',
      dayOffset: 1,
      hour: 10,
      minute: 0,
      partySize: 2,
      tableCode: 'T09',
      name: 'Nguyễn Thu Hà',
      phone: '0977112233',
      status: 'CONFIRMED',
      note: 'Ưu tiên ban công',
    },
    {
      code: 'RSV-SEED-005',
      dayOffset: 1,
      hour: 15,
      minute: 0,
      partySize: 4,
      tableCode: 'T10',
      name: 'Đỗ Khánh Linh',
      phone: '0988445566',
      status: 'PENDING',
    },
    {
      code: 'RSV-SEED-006',
      dayOffset: 2,
      hour: 11,
      minute: 0,
      partySize: 4,
      tableCode: 'T06',
      name: 'Lê Anh Tuấn',
      phone: '0966223344',
      status: 'CONFIRMED',
    },
  ];

  const tableByCode = new Map(tables.map((t) => [t.code, t]));

  for (const r of specs) {
    const startAt = vnWallClock(y, m, d + r.dayOffset, r.hour, r.minute);
    const table = tableByCode.get(r.tableCode);
    await prisma.reservation.upsert({
      where: { code: r.code },
      update: {},
      create: {
        code: r.code,
        userId: r.userId ?? null,
        name: r.name,
        phone: r.phone,
        email: r.email ?? null,
        partySize: r.partySize,
        startAt,
        durationMin: DEFAULT_RESERVATION_DURATION_MIN,
        tableId: table?.id ?? null,
        status: r.status,
        note: r.note ?? null,
        cancelToken: deterministicToken(`reservation-${r.code}`, 32),
      },
    });
  }
}

async function seedSampleStaffCall(tables: Array<{ id: string; code: string }>) {
  const existing = await prisma.staffCall.count();
  if (existing > 0) return;
  const table = tables.find((t) => t.code === 'T05') ?? tables[0];
  if (!table) return;
  await prisma.staffCall.create({
    data: { tableId: table.id },
  });
}

async function seedVouchersAndReviews(
  menuItems: Array<{ id: string; slug: string }>,
  customerIds: string[],
) {
  const nextYear = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

  await prisma.voucher.upsert({
    where: { code: 'KOMOREBI10' },
    update: {},
    create: {
      code: 'KOMOREBI10',
      description: 'Giảm 10% (tối đa 30.000 ₫) cho đơn từ 80.000 ₫',
      discountType: 'PERCENT',
      discountValue: 10,
      minSubtotal: 80000,
      maxDiscount: 30000,
      maxUses: 500,
      expiresAt: nextYear,
      isActive: true,
    },
  });

  await prisma.voucher.upsert({
    where: { code: 'CHAOQUAN' },
    update: {},
    create: {
      code: 'CHAOQUAN',
      description: 'Giảm thẳng 20.000 ₫ cho đơn từ 100.000 ₫',
      discountType: 'FIXED',
      discountValue: 20000,
      minSubtotal: 100000,
      maxDiscount: null,
      maxUses: 300,
      expiresAt: nextYear,
      isActive: true,
    },
  });

  const [c1, c2] = customerIds;
  if (!c1 || !c2) return;

  const bySlug = new Map(menuItems.map((m) => [m.slug, m.id]));
  const sampleReviews = [
    {
      userId: c1,
      slug: 'ca-phe-sua-da',
      rating: 5,
      comment: 'Cà phê phin đậm đà, hậu cacao rõ và không bị gắt, đá tan chậm uống rất êm.',
    },
    {
      userId: c2,
      slug: 'ca-phe-sua-da',
      rating: 5,
      comment: 'Rich Cau Dat phin roast balanced beautifully with condensed milk.',
    },
    {
      userId: c1,
      slug: 'uji-matcha-latte',
      rating: 5,
      comment: 'Matcha Uji thơm umami thật, đánh tay mịn với sữa yến mạch cực kỳ hợp.',
    },
    {
      userId: c2,
      slug: 'ceremonial-matcha-usucha',
      rating: 5,
      comment: 'Authentic Uji first-harvest foam with zero bitterness. Peaceful morning ritual.',
    },
    {
      userId: c1,
      slug: 'hojicha-latte',
      rating: 4,
      comment: 'Hương trà rang ấm áp, ít caffeine nên uống buổi chiều rất dễ chịu.',
    },
    {
      userId: c2,
      slug: 'uji-matcha-tiramisu',
      rating: 5,
      comment: 'Silky mascarpone and earthy Uji powder — pairs effortlessly with espresso.',
    },
    {
      userId: c1,
      slug: 'azuki-dorayaki',
      rating: 5,
      comment: 'Vỏ bánh mềm thơm mật ong, nhân đậu đỏ Hokkaido ít ngọt ăn kèm trà rất hợp.',
    },
  ];

  for (const rev of sampleReviews) {
    const itemId = bySlug.get(rev.slug);
    if (!itemId) continue;
    await prisma.review.upsert({
      where: { userId_menuItemId: { userId: rev.userId, menuItemId: itemId } },
      update: {},
      create: {
        userId: rev.userId,
        menuItemId: itemId,
        rating: rev.rating,
        comment: rev.comment,
      },
    });
  }
}

async function main() {
  console.log('[seed] Starting Komorebi Coffee seed...');
  const uploadDir = path.resolve(__dirname, '..', process.env.UPLOAD_DIR ?? './uploads');

  console.log('[seed] Ensuring warm-graded editorial & menu photography...');
  await ensureSeedImages(uploadDir);

  console.log('[seed] Seeding users & settings...');
  const users = await seedUsers();
  await seedSettings();

  console.log('[seed] Seeding 7 categories, 5 option groups, 42 menu items (7 locales)...');
  const menuItems = await seedCatalog();

  console.log('[seed] Seeding 12 dining tables...');
  const tables = await seedTables();

  const staff = users.find((u) => u.role === 'STAFF') ?? users[0]!;
  const customers = users.filter((u) => u.role === 'CUSTOMER').map((u) => u.id);

  console.log('[seed] Seeding 90-day deterministic order history & today orders...');
  await seedHistoricalAndLiveOrders(menuItems, tables, customers, staff.id);

  console.log('[seed] Seeding upcoming reservations, vouchers, verified reviews & staff call...');
  await seedReservations(tables, customers);
  await seedVouchersAndReviews(menuItems, customers);
  await seedSampleStaffCall(tables);

  console.log('[seed] Komorebi Coffee seed complete!');
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
