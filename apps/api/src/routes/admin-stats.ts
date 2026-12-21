import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireRole } from '../middleware/auth.js';

export const adminStatsRouter = Router();

// ★ Strictly ADMIN-only per spec 5.6 & 9
adminStatsRouter.use('/stats', requireRole('ADMIN'));

function vnDateStr(date: Date): string {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(`${dateStr}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === dateStr;
}

function resolveDateRange(fromQuery?: string, toQuery?: string): {
  fromStr: string;
  toStr: string;
  startDate: Date;
  endDate: Date;
} {
  const now = new Date();
  const defaultTo = vnDateStr(now);
  const defaultFrom = vnDateStr(new Date(now.getTime() - 29 * 86400_000));

  let fromStr = fromQuery && isValidCalendarDate(fromQuery) ? fromQuery : defaultFrom;
  let toStr = toQuery && isValidCalendarDate(toQuery) ? toQuery : defaultTo;

  if (fromStr > toStr) {
    [fromStr, toStr] = [toStr, fromStr];
  }

  const startDate = new Date(`${fromStr}T00:00:00+07:00`);
  const endDate = new Date(`${toStr}T23:59:59.999+07:00`);
  return { fromStr, toStr, startDate, endDate };
}

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  const safe = /^[\t\r=+\-@|]/.test(str) ? `'${str}` : str;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function computeStats(fromQuery?: string, toQuery?: string) {
  const { fromStr, toStr, startDate, endDate } = resolveDateRange(fromQuery, toQuery);

  // ONLY count COMPLETED orders per spec 5.6.6
  const orders = await prisma.order.findMany({
    where: {
      status: 'COMPLETED',
      createdAt: { gte: startDate, lte: endDate },
    },
    select: {
      id: true,
      code: true,
      type: true,
      total: true,
      subtotal: true,
      voucherCode: true,
      discountAmount: true,
      deliveryFee: true,
      paymentMethod: true,
      createdAt: true,
      items: {
        select: {
          nameSnapshot: true,
          quantity: true,
          lineTotal: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  // Pre-populate continuous daily map
  const dailyMap = new Map<string, { date: string; revenue: number; orders: number }>();
  const cursor = new Date(`${fromStr}T12:00:00Z`);
  const endCursor = new Date(`${toStr}T12:00:00Z`);
  let guard = 0;
  while (cursor <= endCursor && guard < 400) {
    const key = cursor.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, revenue: 0, orders: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard += 1;
  }

  const itemAgg = new Map<string, { name: string; quantity: number; revenue: number }>();
  const typeAgg = new Map<string, { type: string; count: number; revenue: number }>([
    ['DINE_IN', { type: 'DINE_IN', count: 0, revenue: 0 }],
    ['PICKUP', { type: 'PICKUP', count: 0, revenue: 0 }],
    ['DELIVERY', { type: 'DELIVERY', count: 0, revenue: 0 }],
  ]);

  // Heatmap: weekday 0=Mon .. 6=Sun × hour 7..21
  const heatCounts = new Map<string, number>();

  let totalRevenue = 0;

  for (const ord of orders) {
    totalRevenue += ord.total;

    const dayKey = vnDateStr(ord.createdAt);
    const dayEntry = dailyMap.get(dayKey) ?? { date: dayKey, revenue: 0, orders: 0 };
    dayEntry.revenue += ord.total;
    dayEntry.orders += 1;
    dailyMap.set(dayKey, dayEntry);

    const tEntry = typeAgg.get(ord.type);
    if (tEntry) {
      tEntry.count += 1;
      tEntry.revenue += ord.total;
    }

    const vn = new Date(ord.createdAt.getTime() + 7 * 60 * 60 * 1000);
    const weekday = (vn.getUTCDay() + 6) % 7; // 0=Mon .. 6=Sun
    const hour = vn.getUTCHours();
    if (hour >= 7 && hour <= 21) {
      const hk = `${weekday}-${hour}`;
      heatCounts.set(hk, (heatCounts.get(hk) ?? 0) + 1);
    }

    for (const it of ord.items) {
      const cur = itemAgg.get(it.nameSnapshot) ?? {
        name: it.nameSnapshot,
        quantity: 0,
        revenue: 0,
      };
      cur.quantity += it.quantity;
      cur.revenue += it.lineTotal;
      itemAgg.set(it.nameSnapshot, cur);
    }
  }

  const completedOrders = orders.length;
  const averageOrderValue = completedOrders > 0 ? Math.round(totalRevenue / completedOrders) : 0;

  const topItems = Array.from(itemAgg.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, 10);

  const orderTypes = Array.from(typeAgg.values()).map((row) => ({
    ...row,
    sharePct: completedOrders > 0 ? Math.round((row.count / completedOrders) * 100) : 0,
  }));

  let maxHeat = 0;
  const heatmap: Array<{ weekday: number; hour: number; count: number }> = [];
  for (let w = 0; w < 7; w += 1) {
    for (let h = 7; h <= 21; h += 1) {
      const count = heatCounts.get(`${w}-${h}`) ?? 0;
      if (count > maxHeat) maxHeat = count;
      heatmap.push({ weekday: w, hour: h, count });
    }
  }

  return {
    range: { from: fromStr, to: toStr },
    summary: {
      totalRevenue,
      completedOrders,
      averageOrderValue,
    },
    daily: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    topItems,
    orderTypes,
    heatmap,
    maxHeat,
    orders,
  };
}

adminStatsRouter.get('/stats', async (req, res, next) => {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const result = await computeStats(from, to);

    res.json({
      range: result.range,
      summary: result.summary,
      daily: result.daily,
      topItems: result.topItems,
      orderTypes: result.orderTypes,
      heatmap: result.heatmap,
      maxHeat: result.maxHeat,
    });
  } catch (err) {
    next(err);
  }
});

adminStatsRouter.get('/stats/export.csv', async (req, res, next) => {
  try {
    const from = typeof req.query.from === 'string' ? req.query.from : undefined;
    const to = typeof req.query.to === 'string' ? req.query.to : undefined;
    const result = await computeStats(from, to);

    const lines: string[] = [
      ['Date', 'Completed Orders', 'Revenue (VND)'].join(','),
      ...result.daily.map((d) =>
        [escapeCsvCell(d.date), escapeCsvCell(d.orders), escapeCsvCell(d.revenue)].join(','),
      ),
      '',
      ['Order Code', 'Type', 'Payment Method', 'Subtotal (VND)', 'Voucher Code', 'Discount (VND)', 'Delivery Fee (VND)', 'Total (VND)', 'Created At'].join(','),
      ...result.orders.map((o) =>
        [
          escapeCsvCell(o.code),
          escapeCsvCell(o.type),
          escapeCsvCell(o.paymentMethod),
          escapeCsvCell(o.subtotal),
          escapeCsvCell(o.voucherCode ?? ''),
          escapeCsvCell(o.discountAmount),
          escapeCsvCell(o.deliveryFee),
          escapeCsvCell(o.total),
          escapeCsvCell(o.createdAt.toISOString()),
        ].join(','),
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="komorebi-stats-${result.range.from}-to-${result.range.to}.csv"`,
    );
    res.send(`\uFEFF${lines.join('\n')}`);
  } catch (err) {
    next(err);
  }
});
