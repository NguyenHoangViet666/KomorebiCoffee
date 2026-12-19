import {
  DEFAULT_DELIVERY_FEE,
  DEFAULT_FREE_DELIVERY_THRESHOLD,
  shopSettingsSchema,
  type ShopSettings,
} from '@komorebi/shared';
import { prisma } from './prisma.js';

const DEFAULT_DAY = { open: '07:00', close: '22:00', closed: false };

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: 'Komorebi Coffee',
  address: '42 Lý Tự Trọng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
  phone: '028 3824 0918',
  openingHours: {
    mon: DEFAULT_DAY,
    tue: DEFAULT_DAY,
    wed: DEFAULT_DAY,
    thu: DEFAULT_DAY,
    fri: DEFAULT_DAY,
    sat: DEFAULT_DAY,
    sun: DEFAULT_DAY,
  },
  deliveryFee: DEFAULT_DELIVERY_FEE,
  freeDeliveryThreshold: DEFAULT_FREE_DELIVERY_THRESHOLD,
  forceOpen: true,
};

const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function getVietnamClock(date = new Date()): {
  dayKey: (typeof DAY_KEYS)[number];
  minutesFromMidnight: number;
  dateStr: string;
} {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const dayKey = DAY_KEYS[vn.getUTCDay()] ?? 'mon';
  const minutesFromMidnight = vn.getUTCHours() * 60 + vn.getUTCMinutes();
  const yyyy = vn.getUTCFullYear();
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  return { dayKey, minutesFromMidnight, dateStr: `${yyyy}-${mm}-${dd}` };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function isShopOpenNow(settings: ShopSettings, now = new Date()): boolean {
  if (settings.forceOpen) return true;
  const { dayKey, minutesFromMidnight } = getVietnamClock(now);
  const hours = settings.openingHours[dayKey];
  if (!hours || hours.closed) return false;
  const openMin = parseTimeToMinutes(hours.open);
  const closeMin = parseTimeToMinutes(hours.close);
  return minutesFromMidnight >= openMin && minutesFromMidnight < closeMin;
}

export async function getShopSettings(): Promise<ShopSettings> {
  const row = await prisma.setting.findUnique({ where: { key: 'shop' } });
  if (!row) return DEFAULT_SHOP_SETTINGS;
  const parsed = shopSettingsSchema.safeParse(row.value);
  return parsed.success ? parsed.data : DEFAULT_SHOP_SETTINGS;
}
