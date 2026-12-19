import { describe, expect, it } from 'vitest';
import {
  canTransitionOrderStatus,
  formatVnd,
  resolveTranslation,
  vnPhoneSchema,
} from './index.js';

describe('@komorebi/shared', () => {
  it('enforces order status transition rules', () => {
    expect(canTransitionOrderStatus('PENDING', 'CONFIRMED', 'STAFF')).toBe(true);
    expect(canTransitionOrderStatus('PENDING', 'CANCELLED', 'GUEST')).toBe(true);
    expect(canTransitionOrderStatus('CONFIRMED', 'CANCELLED', 'CUSTOMER')).toBe(false);
    expect(canTransitionOrderStatus('CONFIRMED', 'CANCELLED', 'STAFF')).toBe(true);
    expect(canTransitionOrderStatus('PREPARING', 'CANCELLED', 'ADMIN')).toBe(false);
    expect(canTransitionOrderStatus('PENDING', 'READY', 'ADMIN')).toBe(false);
    expect(canTransitionOrderStatus('READY', 'COMPLETED', 'STAFF')).toBe(true);
  });

  it('validates Vietnamese phone numbers', () => {
    expect(vnPhoneSchema.safeParse('0912345678').success).toBe(true);
    expect(vnPhoneSchema.safeParse('0912 345 678').success).toBe(true);
    expect(vnPhoneSchema.safeParse('+84912345678').success).toBe(true);
    expect(vnPhoneSchema.safeParse('0123456789').success).toBe(false);
    expect(vnPhoneSchema.safeParse('12345').success).toBe(false);
  });

  it('applies translation fallback chain requested -> en -> vi', () => {
    const items = [
      { locale: 'vi', name: 'Cà phê sữa đá' },
      { locale: 'en', name: 'Iced Milk Coffee' },
    ];
    expect(resolveTranslation(items, 'ja')?.name).toBe('Iced Milk Coffee');
    expect(resolveTranslation([{ locale: 'vi', name: 'Cà phê sữa đá' }], 'ja')?.name).toBe(
      'Cà phê sữa đá',
    );
    expect(resolveTranslation(items, 'vi')?.name).toBe('Cà phê sữa đá');
  });

  it('formats VND currency without decimals', () => {
    const viFormatted = formatVnd(45000, 'vi');
    expect(viFormatted).toContain('45');
    expect(viFormatted).not.toContain(',00');
  });
});
