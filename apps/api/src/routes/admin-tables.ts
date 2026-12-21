import { Router } from 'express';
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../middleware/error.js';

export const adminTablesRouter = Router();

const tableSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9-]+$/),
  name: z.string().trim().min(1).max(80),
  seats: z.number().int().min(1).max(20),
  area: z.string().trim().max(80).nullable().optional(),
  isActive: z.boolean().default(true),
});

function buildQrUrl(qrToken: string): string {
  const origin = env.WEB_ORIGIN.split(',')[0]?.trim().replace(/\/+$/, '') || 'http://localhost:5173';
  return `${origin}/t/${qrToken}`;
}

function generateQrToken(code: string): string {
  return `kmb-${code.toLowerCase()}-${crypto.randomBytes(8).toString('hex')}`;
}

adminTablesRouter.get('/tables', async (_req, res, next) => {
  try {
    const tables = await prisma.diningTable.findMany({
      orderBy: { code: 'asc' },
      include: {
        orders: {
          where: {
            type: 'DINE_IN',
            status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] },
          },
          select: { id: true, code: true, status: true, total: true },
        },
      },
    });

    const tablesWithQr = await Promise.all(
      tables.map(async (t) => {
        const qrUrl = buildQrUrl(t.qrToken);
        const qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 320,
          margin: 2,
          color: {
            dark: '#1C1C1A',
            light: '#FAFAF7',
          },
        });
        return {
          id: t.id,
          code: t.code,
          name: t.name,
          seats: t.seats,
          area: t.area,
          qrToken: t.qrToken,
          isActive: t.isActive,
          qrUrl,
          qrDataUrl,
          activeOrders: t.orders,
          activeOrderCount: t.orders.length,
        };
      }),
    );

    res.json({ tables: tablesWithQr });
  } catch (err) {
    next(err);
  }
});

adminTablesRouter.post('/tables', async (req, res, next) => {
  try {
    const data = tableSchema.parse(req.body);
    const created = await prisma.diningTable.create({
      data: {
        code: data.code.toUpperCase(),
        name: data.name,
        seats: data.seats,
        area: data.area ?? null,
        isActive: data.isActive,
        qrToken: generateQrToken(data.code),
      },
    });
    res.status(201).json({
      table: { ...created, qrUrl: buildQrUrl(created.qrToken), activeOrders: [], activeOrderCount: 0 },
    });
  } catch (err) {
    next(err);
  }
});

adminTablesRouter.patch('/tables/:id', async (req, res, next) => {
  try {
    const data = tableSchema.partial().parse(req.body);
    const updated = await prisma.diningTable.update({
      where: { id: req.params.id },
      data: {
        ...(data.code !== undefined ? { code: data.code.toUpperCase() } : {}),
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.seats !== undefined ? { seats: data.seats } : {}),
        ...(data.area !== undefined ? { area: data.area } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
    res.json({ table: { ...updated, qrUrl: buildQrUrl(updated.qrToken) } });
  } catch (err) {
    next(err);
  }
});

adminTablesRouter.delete('/tables/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const recentCutoff = new Date(Date.now() - 90 * 60_000);
    const [activeOrders, upcomingReservations] = await Promise.all([
      prisma.order.count({
        where: {
          tableId: id,
          status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] },
        },
      }),
      prisma.reservation.count({
        where: {
          tableId: id,
          status: { in: ['PENDING', 'CONFIRMED', 'SEATED'] },
          startAt: { gte: recentCutoff },
        },
      }),
    ]);

    if (activeOrders > 0 || upcomingReservations > 0) {
      throw new AppError(
        409,
        'TABLE_IN_USE',
        'Cannot delete a table with active orders or upcoming reservations',
      );
    }

    await prisma.diningTable.delete({ where: { id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminTablesRouter.post('/tables/:id/regenerate-qr', async (req, res, next) => {
  try {
    const existing = await prisma.diningTable.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, 'TABLE_NOT_FOUND', 'Dining table not found');

    const updated = await prisma.diningTable.update({
      where: { id: existing.id },
      data: { qrToken: generateQrToken(existing.code) },
    });

    res.json({ table: { ...updated, qrUrl: buildQrUrl(updated.qrToken) } });
  } catch (err) {
    next(err);
  }
});

adminTablesRouter.get('/tables/:id/qr.png', async (req, res, next) => {
  try {
    const table = await prisma.diningTable.findUnique({ where: { id: req.params.id } });
    if (!table) throw new AppError(404, 'TABLE_NOT_FOUND', 'Dining table not found');

    const url = buildQrUrl(table.qrToken);
    const pngBuffer = await QRCode.toBuffer(url, {
      type: 'png',
      width: 480,
      margin: 2,
      color: {
        dark: '#1C1C1A',
        light: '#FAFAF7',
      },
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Disposition', `inline; filename="komorebi-${table.code}-qr.png"`);
    res.send(pngBuffer);
  } catch (err) {
    next(err);
  }
});
