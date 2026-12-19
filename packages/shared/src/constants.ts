export const SUPPORTED_LOCALES = ['vi', 'en', 'ja', 'zh', 'ko', 'de', 'ru'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'vi';

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  vi: 'Tiếng Việt',
  en: 'English',
  ja: '日本語',
  zh: '简体中文',
  ko: '한국어',
  de: 'Deutsch',
  ru: 'Русский',
};

export const USER_ROLES = ['CUSTOMER', 'STAFF', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_TYPES = ['PICKUP', 'DELIVERY', 'DINE_IN'] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_METHODS = ['MOCK_CARD', 'MOCK_EWALLET', 'CASH'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const OPTION_SELECTION_TYPES = ['SINGLE', 'MULTI'] as const;
export type OptionSelectionType = (typeof OPTION_SELECTION_TYPES)[number];

export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'SEATED',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const MENU_TAGS = ['hot', 'iced', 'vegan', 'caffeine-free', 'bestseller'] as const;
export type MenuTag = (typeof MENU_TAGS)[number];

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY'],
  READY: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus,
  actor: 'CUSTOMER' | 'STAFF' | 'ADMIN' | 'GUEST',
): boolean {
  const allowed = ORDER_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    return false;
  }
  if (from === 'CONFIRMED' && to === 'CANCELLED') {
    return actor === 'STAFF' || actor === 'ADMIN';
  }
  if (from === 'PENDING' && to === 'CANCELLED') {
    return true;
  }
  return actor === 'STAFF' || actor === 'ADMIN';
}

export const DEMO_TEST_CARDS = {
  SUCCESS: '4242424242424242',
  FAIL: '4000000000000002',
} as const;

export const SHOP_TIMEZONE = 'Asia/Ho_Chi_Minh';

export const DEFAULT_DELIVERY_FEE = 15000;
export const DEFAULT_FREE_DELIVERY_THRESHOLD = 200000;
export const DEFAULT_RESERVATION_DURATION_MIN = 90;
export const STAFF_CALL_COOLDOWN_SEC = 60;
