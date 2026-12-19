import { Router } from 'express';
import {
  canTransitionOrderStatus,
  shopSettingsSchema,
  updateOrderStatusSchema,
  type OrderStatus,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getShopSettings } from '../lib/settings.js';
import { emitOrderUpdated } from '../lib/socket.js';
import { requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import { ORDER_DETAIL_INCLUDE } from './orders.js';

export const adminRouter = Router();

// All admin routes require at least STAFF or ADMIN
adminRouter.use(requireRole('STAFF', 'ADMIN'));

adminRouter.patch('/orders/:id/status', async (req, res, next) => {
  try {
    const { status: nextStatus } = updateOrderStatusSchema.parse(req.body);
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { table: { select: { qrToken: true } } },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    const allowed = canTransitionOrderStatus(
      order.status as OrderStatus,
      nextStatus,
      req.user!.role,
    );
    if (!allowed) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot transition order from ${order.status} to ${nextStatus}`,
      );
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: nextStatus,
        statusHistory: {
          create: {
            fromStatus: order.status,
            toStatus: nextStatus,
            changedByUserId: req.user!.id,
          },
        },
      },
      include: ORDER_DETAIL_INCLUDE,
    });

    emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/orders/:id/mark-paid', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { table: { select: { qrToken: true } } },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        payments: {
          create: {
            method: order.paymentMethod,
            amount: order.total,
            status: 'PAID',
            providerRef: `CASH-STAFF-${req.user!.id.slice(-6)}`,
          },
        },
      },
      include: ORDER_DETAIL_INCLUDE,
    });

    emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/settings', requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const settings = await getShopSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/settings', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const settings = shopSettingsSchema.parse(req.body);
    await prisma.setting.upsert({
      where: { key: 'shop' },
      update: { value: settings },
      create: { key: 'shop', value: settings },
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});
