import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { validateVoucherSchema } from '@komorebi/shared';
import { evaluateVoucher } from '../lib/vouchers.js';

export const vouchersRouter = Router();

const voucherLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many promo code attempts. Please wait a moment.',
      },
    });
  },
});

vouchersRouter.post('/vouchers/validate', voucherLimiter, async (req, res, next) => {
  try {
    const input = validateVoucherSchema.parse(req.body);
    const { voucher, discountAmount } = await evaluateVoucher(input.code, input.subtotal);

    res.json({
      valid: true,
      voucher: {
        code: voucher.code,
        description: voucher.description,
        discountType: voucher.discountType,
        discountValue: voucher.discountValue,
        minSubtotal: voucher.minSubtotal,
        maxDiscount: voucher.maxDiscount,
      },
      discountAmount,
    });
  } catch (err) {
    next(err);
  }
});
