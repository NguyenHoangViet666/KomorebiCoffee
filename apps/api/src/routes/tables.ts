import { Router } from 'express';
import { STAFF_CALL_COOLDOWN_SEC } from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { emitStaffCallCreated } from '../lib/socket.js';
import { AppError } from '../middleware/error.js';
import { ORDER_DETAIL_INCLUDE } from './orders.js';

export const tablesRouter = Router();

tablesRouter.get('/tables/by-token/:qrToken', async (req, res, next) => {
  try {
    const table = await prisma.diningTable.findUnique({
      where: { qrToken: req.params.qrToken },
      select: {
        id: true,
        code: true,
        name: true,
        seats: true,
        area: true,
        qrToken: true,
        isActive: true,
      },
    });

    if (!table || !table.isActive) {
      throw new AppError(404, 'INVALID_TABLE_QR', 'Table QR code is invalid or inactive');
    }

    res.json({ table });
  } catch (err) {
    next(err);
  }
});

tablesRouter.get('/tables/by-token/:qrToken/orders', async (req, res, next) => {
  try {
    const table = await prisma.diningTable.findUnique({
      where: { qrToken: req.params.qrToken },
      select: { id: true, isActive: true },
    });

    if (!table || !table.isActive) {
      throw new AppError(404, 'INVALID_TABLE_QR', 'Table QR code is invalid or inactive');
    }

    const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const startOfToday = new Date(
      Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate(), -7, 0, 0, 0),
    );

    const orders = await prisma.order.findMany({
      where: {
        tableId: table.id,
        type: 'DINE_IN',
        createdAt: { gte: startOfToday },
      },
      orderBy: { createdAt: 'desc' },
      include: ORDER_DETAIL_INCLUDE,
    });

    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

tablesRouter.post('/tables/by-token/:qrToken/call-staff', async (req, res, next) => {
  try {
    const table = await prisma.diningTable.findUnique({
      where: { qrToken: req.params.qrToken },
      select: { id: true, code: true, name: true, area: true, qrToken: true, isActive: true },
    });

    if (!table || !table.isActive) {
      throw new AppError(404, 'INVALID_TABLE_QR', 'Table QR code is invalid or inactive');
    }

    const latest = await prisma.staffCall.findFirst({
      where: { tableId: table.id },
      orderBy: { createdAt: 'desc' },
    });

    if (latest) {
      const elapsedSec = (Date.now() - latest.createdAt.getTime()) / 1000;
      if (elapsedSec < STAFF_CALL_COOLDOWN_SEC) {
        const retryAfterSec = Math.ceil(STAFF_CALL_COOLDOWN_SEC - elapsedSec);
        throw new AppError(
          429,
          'STAFF_CALL_COOLDOWN',
          `Please wait ${retryAfterSec}s before calling staff again`,
          { retryAfterSec },
        );
      }
    }

    const staffCall = await prisma.staffCall.create({
      data: { tableId: table.id },
      include: {
        table: { select: { id: true, code: true, name: true, area: true, qrToken: true } },
      },
    });

    emitStaffCallCreated(staffCall);
    res.status(201).json({ staffCall, cooldownSec: STAFF_CALL_COOLDOWN_SEC });
  } catch (err) {
    next(err);
  }
});
