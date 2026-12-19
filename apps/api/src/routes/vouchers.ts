import { Router } from 'express';
import { validateVoucherSchema } from '@komorebi/shared';
import { evaluateVoucher } from '../lib/vouchers.js';

export const vouchersRouter = Router();

vouchersRouter.post('/vouchers/validate', async (req, res, next) => {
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
