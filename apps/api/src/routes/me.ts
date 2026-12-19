import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { ORDER_DETAIL_INCLUDE } from './orders.js';

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get('/orders', async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: ORDER_DETAIL_INCLUDE,
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

meRouter.get('/reservations', async (req, res, next) => {
  try {
    const reservations = await prisma.reservation.findMany({
      where: { userId: req.user!.id },
      orderBy: { startAt: 'desc' },
      take: 50,
      include: {
        table: { select: { id: true, code: true, name: true, seats: true, area: true } },
      },
    });
    res.json({ reservations });
  } catch (err) {
    next(err);
  }
});
