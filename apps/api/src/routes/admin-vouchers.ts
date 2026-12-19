import { Router } from 'express';
import { createVoucherSchema } from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { normalizeVoucherCode } from '../lib/vouchers.js';
import { requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const adminVouchersRouter = Router();

// Strictly ADMIN-only (★)
adminVouchersRouter.use('/vouchers', requireRole('ADMIN'));

adminVouchersRouter.get('/vouchers', async (_req, res, next) => {
  try {
    const vouchers = await prisma.voucher.findMany({
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ vouchers });
  } catch (err) {
    next(err);
  }
});

adminVouchersRouter.post('/vouchers', async (req, res, next) => {
  try {
    const input = createVoucherSchema.parse(req.body);
    if (input.discountType === 'PERCENT' && input.discountValue > 100) {
      throw new AppError(400, 'INVALID_PERCENT', 'Percentage discount cannot exceed 100%');
    }

    const code = normalizeVoucherCode(input.code);
    const created = await prisma.voucher.create({
      data: {
        code,
        description: input.description,
        discountType: input.discountType,
        discountValue: input.discountValue,
        minSubtotal: input.minSubtotal,
        maxDiscount: input.maxDiscount ?? null,
        maxUses: input.maxUses ?? null,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        isActive: input.isActive,
      },
    });
    res.status(201).json({ voucher: created });
  } catch (err) {
    next(err);
  }
});

adminVouchersRouter.patch('/vouchers/:id', async (req, res, next) => {
  try {
    const input = createVoucherSchema.partial().parse(req.body);
    if (input.discountType === 'PERCENT' && input.discountValue && input.discountValue > 100) {
      throw new AppError(400, 'INVALID_PERCENT', 'Percentage discount cannot exceed 100%');
    }

    const updated = await prisma.voucher.update({
      where: { id: req.params.id },
      data: {
        ...(input.code !== undefined ? { code: normalizeVoucherCode(input.code) } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
        ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
        ...(input.minSubtotal !== undefined ? { minSubtotal: input.minSubtotal } : {}),
        ...(input.maxDiscount !== undefined ? { maxDiscount: input.maxDiscount } : {}),
        ...(input.maxUses !== undefined ? { maxUses: input.maxUses } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    res.json({ voucher: updated });
  } catch (err) {
    next(err);
  }
});

adminVouchersRouter.delete('/vouchers/:id', async (req, res, next) => {
  try {
    await prisma.voucher.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
