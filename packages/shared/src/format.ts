import {
  DEFAULT_LOCALE,
  SHOP_TIMEZONE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from './constants.js';

const INTL_LOCALE_MAP: Record<SupportedLocale, string> = {
  vi: 'vi-VN',
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  de: 'de-DE',
  ru: 'ru-RU',
};

export function toIntlLocale(locale: SupportedLocale): string {
  return INTL_LOCALE_MAP[locale] ?? 'vi-VN';
}

export function normalizeLocale(input?: string | null): SupportedLocale {
  if (!input) return DEFAULT_LOCALE;
  const base = input.toLowerCase().split(/[-_,;]/)[0]?.trim() ?? '';
  if ((SUPPORTED_LOCALES as readonly string[]).includes(base)) {
    return base as SupportedLocale;
  }
  return DEFAULT_LOCALE;
}

export function formatVnd(amount: number, locale: SupportedLocale = DEFAULT_LOCALE): string {
  return new Intl.NumberFormat(toIntlLocale(locale), {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatShopDateTime(
  date: Date | string,
  locale: SupportedLocale = DEFAULT_LOCALE,
  options?: Intl.DateTimeFormatOptions,
): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const formatOpts: Intl.DateTimeFormatOptions = options
    ? { timeZone: SHOP_TIMEZONE, ...options }
    : { timeZone: SHOP_TIMEZONE, dateStyle: 'medium', timeStyle: 'short' };
  return new Intl.DateTimeFormat(toIntlLocale(locale), formatOpts).format(d);
}

/**
 * Resolve translation with fallback chain: requested locale -> en -> vi -> first available.
 */
export function resolveTranslation<T extends { locale: string }>(
  translations: readonly T[],
  requestedLocale: SupportedLocale,
): T | undefined {
  if (translations.length === 0) return undefined;
  const order: string[] = [requestedLocale, 'en', 'vi'];
  for (const loc of order) {
    const found = translations.find((t) => t.locale === loc);
    if (found) return found;
  }
  return translations[0];
}
