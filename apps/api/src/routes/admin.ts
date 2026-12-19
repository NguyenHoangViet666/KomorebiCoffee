import { Router } from 'express';
import { shopSettingsSchema } from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getShopSettings } from '../lib/settings.js';
import { requireRole } from '../middleware/auth.js';
import { adminOrdersRouter } from './admin-orders.js';
import { adminMenuRouter } from './admin-menu.js';
import { adminTablesRouter } from './admin-tables.js';
import { adminReservationsRouter } from './admin-reservations.js';
import { adminStatsRouter } from './admin-stats.js';
import { adminStaffRouter } from './admin-staff.js';
import { adminVouchersRouter } from './admin-vouchers.js';

export const adminRouter = Router();

// All admin routes require at least STAFF or ADMIN
adminRouter.use(requireRole('STAFF', 'ADMIN'));

adminRouter.use(adminOrdersRouter);
adminRouter.use(adminMenuRouter);
adminRouter.use(adminTablesRouter);
adminRouter.use(adminReservationsRouter);
adminRouter.use(adminStatsRouter);
adminRouter.use(adminStaffRouter);
adminRouter.use(adminVouchersRouter);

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
