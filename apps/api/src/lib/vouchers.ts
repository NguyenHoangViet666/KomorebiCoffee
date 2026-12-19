import type { Voucher } from '@prisma/client';
import { prisma } from './prisma.js';
import { AppError } from '../middleware/error.js';

export interface EvaluatedVoucher {
  voucher: Voucher;
  discountAmount: number;
}

export function normalizeVoucherCode(code: string): string {
  return code.trim().toUpperCase();
}

export function calculateVoucherDiscount(voucher: Voucher, subtotal: number): number {
  if (subtotal <= 0) return 0;
  let raw = 0;
  if (voucher.discountType === 'PERCENT') {
    raw = Math.round((subtotal * voucher.discountValue) / 100);
    if (voucher.maxDiscount !== null && voucher.maxDiscount !== undefined) {
      raw = Math.min(raw, voucher.maxDiscount);
    }
  } else {
    raw = voucher.discountValue;
  }
  return Math.max(0, Math.min(subtotal, raw));
}

export async function evaluateVoucher(code: string, subtotal: number): Promise<EvaluatedVoucher> {
  const normalized = normalizeVoucherCode(code);
  const voucher = await prisma.voucher.findUnique({ where: { code: normalized } });

  if (!voucher) {
    throw new AppError(404, 'VOUCHER_NOT_FOUND', 'Promo code not found');
  }
  if (!voucher.isActive) {
    throw new AppError(400, 'VOUCHER_INACTIVE', 'This promo code is currently inactive');
  }
  if (voucher.expiresAt && voucher.expiresAt.getTime() <= Date.now()) {
    throw new AppError(400, 'VOUCHER_EXPIRED', 'This promo code has expired');
  }
  if (voucher.maxUses !== null && voucher.usedCount >= voucher.maxUses) {
    throw new AppError(400, 'VOUCHER_EXHAUSTED', 'This promo code has reached its redemption limit');
  }
  if (subtotal < voucher.minSubtotal) {
    throw new AppError(
      400,
      'VOUCHER_MIN_SUBTOTAL',
      `Minimum order subtotal of ${voucher.minSubtotal.toLocaleString('vi-VN')} ₫ required`,
    );
  }

  return {
    voucher,
    discountAmount: calculateVoucherDiscount(voucher, subtotal),
  };
}
