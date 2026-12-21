import { Router } from 'express';
import { z } from 'zod';
import {
  canTransitionOrderStatus,
  ORDER_STATUSES,
  ORDER_TYPES,
  updateOrderStatusSchema,
  type OrderStatus,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { emitOrderUpdated, emitStaffCallResolved } from '../lib/socket.js';
import { AppError } from '../middleware/error.js';
import { ORDER_DETAIL_INCLUDE } from './orders.js';

export const adminOrdersRouter = Router();

function getTodayVnBounds(): { start: Date; end: Date } {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = vnNow.getUTCFullYear();
  const m = vnNow.getUTCMonth();
  const d = vnNow.getUTCDate();
  const start = new Date(Date.UTC(y, m, d, -7, 0, 0, 0));
  const end = new Date(Date.UTC(y, m, d + 1, -7, 0, 0, 0));
  return { start, end };
}

adminOrdersRouter.get('/dashboard', async (req, res, next) => {
  try {
    const { start, end } = getTodayVnBounds();
    const isAdmin = req.user?.role === 'ADMIN';

    const [ordersTodayCount, pendingCount, reservationsTodayCount, openStaffCalls, completedToday] =
      await Promise.all([
        prisma.order.count({
          where: { createdAt: { gte: start, lt: end } },
        }),
        prisma.order.count({
          where: { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING'] } },
        }),
        prisma.reservation.count({
          where: {
            startAt: { gte: start, lt: end },
            status: { notIn: ['CANCELLED'] },
          },
        }),
        prisma.staffCall.findMany({
          where: { resolvedAt: null },
          orderBy: { createdAt: 'desc' },
          include: {
            table: { select: { id: true, code: true, name: true, area: true, qrToken: true } },
          },
        }),
        isAdmin
          ? prisma.order.aggregate({
              where: {
                createdAt: { gte: start, lt: end },
                status: 'COMPLETED',
              },
              _sum: { total: true },
            })
          : Promise.resolve(null),
      ]);

    res.json({
      ordersToday: ordersTodayCount,
      ...(isAdmin ? { revenueToday: completedToday?._sum.total ?? 0 } : {}),
      pendingOrders: pendingCount,
      reservationsToday: reservationsTodayCount,
      openStaffCalls,
    });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.get('/staff-calls', async (req, res, next) => {
  try {
    const openOnly = req.query.open === 'true';
    const calls = await prisma.staffCall.findMany({
      where: openOnly ? { resolvedAt: null } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        table: { select: { id: true, code: true, name: true, area: true, qrToken: true } },
        resolvedBy: { select: { id: true, name: true } },
      },
    });
    res.json({ staffCalls: calls });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.patch('/staff-calls/:id/resolve', async (req, res, next) => {
  try {
    const existing = await prisma.staffCall.findUnique({
      where: { id: req.params.id },
      include: { table: { select: { id: true, code: true, name: true, qrToken: true } } },
    });
    if (!existing) {
      throw new AppError(404, 'STAFF_CALL_NOT_FOUND', 'Staff call not found');
    }

    const resolved = await prisma.staffCall.update({
      where: { id: existing.id },
      data: {
        resolvedAt: new Date(),
        resolvedByUserId: req.user!.id,
      },
      include: {
        table: { select: { id: true, code: true, name: true, area: true, qrToken: true } },
        resolvedBy: { select: { id: true, name: true } },
      },
    });

    emitStaffCallResolved(resolved, existing.table.qrToken);
    res.json({ staffCall: resolved });
  } catch (err) {
    next(err);
  }
});

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const listOrdersQuerySchema = z.object({
  view: z.enum(['kanban', 'list']).optional().default('list'),
  status: z.enum(ORDER_STATUSES).optional(),
  type: z.enum(ORDER_TYPES).optional(),
  q: z.string().trim().optional(),
  from: z.string().regex(isoDateRegex, 'from must be YYYY-MM-DD').optional(),
  to: z.string().regex(isoDateRegex, 'to must be YYYY-MM-DD').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

adminOrdersRouter.get('/orders', async (req, res, next) => {
  try {
    const query = listOrdersQuerySchema.parse(req.query);
    const where: Record<string, unknown> = {};

    if (query.status) where.status = query.status;
    if (query.type) where.type = query.type;
    if (query.q) {
      where.OR = [
        { code: { contains: query.q } },
        { phone: { contains: query.q } },
        { customerName: { contains: query.q } },
      ];
    }

    if (query.from || query.to) {
      const createdAt: Record<string, Date> = {};
      if (query.from) createdAt.gte = new Date(`${query.from}T00:00:00+07:00`);
      if (query.to) createdAt.lte = new Date(`${query.to}T23:59:59+07:00`);
      where.createdAt = createdAt;
    } else if (query.view === 'kanban') {
      // Kanban focuses on active orders + today's completed/cancelled so it stays crisp and fast
      const { start } = getTodayVnBounds();
      where.OR = [
        { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] } },
        { createdAt: { gte: start } },
      ];
      if (query.q) {
        where.AND = [
          {
            OR: [
              { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] } },
              { createdAt: { gte: start } },
            ],
          },
          {
            OR: [
              { code: { contains: query.q } },
              { phone: { contains: query.q } },
              { customerName: { contains: query.q } },
            ],
          },
        ];
        delete where.OR;
      }
    }

    const skip = query.view === 'kanban' ? 0 : (query.page - 1) * query.limit;
    const take = query.view === 'kanban' ? 80 : query.limit;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: ORDER_DETAIL_INCLUDE,
      }),
      prisma.order.count({ where }),
    ]);

    res.json({
      orders,
      pagination: {
        page: query.page,
        limit: take,
        total,
        totalPages: Math.max(1, Math.ceil(total / take)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: ORDER_DETAIL_INCLUDE,
    });
    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.patch('/orders/:id/status', async (req, res, next) => {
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

    const isCancelling = nextStatus === 'CANCELLED';
    const shouldRefund = isCancelling && order.paymentStatus === 'PAID';

    const updated = await prisma.$transaction(async (tx) => {
      if (isCancelling && order.voucherCode) {
        await tx.voucher.updateMany({
          where: { code: order.voucherCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: nextStatus,
          ...(shouldRefund
            ? {
                paymentStatus: 'REFUNDED',
                payments: {
                  create: {
                    method: order.paymentMethod,
                    amount: order.total,
                    status: 'REFUNDED',
                    providerRef: `ADMIN-REFUND-${req.user!.id.slice(-6)}`,
                  },
                },
              }
            : {}),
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
    });

    emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

adminOrdersRouter.patch('/orders/:id/mark-paid', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { table: { select: { qrToken: true } } },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }
    if (order.status === 'CANCELLED') {
      throw new AppError(409, 'ORDER_CANCELLED', 'Cannot mark a cancelled order as paid');
    }
    if (order.paymentStatus === 'PAID') {
      throw new AppError(409, 'ALREADY_PAID', 'This order is already marked as paid');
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
