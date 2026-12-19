import i18n, { type Resource } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  normalizeLocale,
  type SupportedLocale,
} from '@komorebi/shared';

import viCommon from '../locales/vi/common.json';
import viMenu from '../locales/vi/menu.json';
import viCart from '../locales/vi/cart.json';
import viCheckout from '../locales/vi/checkout.json';
import viReservation from '../locales/vi/reservation.json';
import viAccount from '../locales/vi/account.json';
import viAdmin from '../locales/vi/admin.json';

import enCommon from '../locales/en/common.json';
import enMenu from '../locales/en/menu.json';
import enCart from '../locales/en/cart.json';
import enCheckout from '../locales/en/checkout.json';
import enReservation from '../locales/en/reservation.json';
import enAccount from '../locales/en/account.json';
import enAdmin from '../locales/en/admin.json';

import jaCommon from '../locales/ja/common.json';
import jaMenu from '../locales/ja/menu.json';
import jaCart from '../locales/ja/cart.json';
import jaCheckout from '../locales/ja/checkout.json';
import jaReservation from '../locales/ja/reservation.json';
import jaAccount from '../locales/ja/account.json';

import zhCommon from '../locales/zh/common.json';
import zhMenu from '../locales/zh/menu.json';
import zhCart from '../locales/zh/cart.json';
import zhCheckout from '../locales/zh/checkout.json';
import zhReservation from '../locales/zh/reservation.json';
import zhAccount from '../locales/zh/account.json';

import koCommon from '../locales/ko/common.json';
import koMenu from '../locales/ko/menu.json';
import koCart from '../locales/ko/cart.json';
import koCheckout from '../locales/ko/checkout.json';
import koReservation from '../locales/ko/reservation.json';
import koAccount from '../locales/ko/account.json';

import deCommon from '../locales/de/common.json';
import deMenu from '../locales/de/menu.json';
import deCart from '../locales/de/cart.json';
import deCheckout from '../locales/de/checkout.json';
import deReservation from '../locales/de/reservation.json';
import deAccount from '../locales/de/account.json';

import ruCommon from '../locales/ru/common.json';
import ruMenu from '../locales/ru/menu.json';
import ruCart from '../locales/ru/cart.json';
import ruCheckout from '../locales/ru/checkout.json';
import ruReservation from '../locales/ru/reservation.json';
import ruAccount from '../locales/ru/account.json';

const loadedCjkFonts = new Set<string>();

/**
 * Lazy-load CJK @fontsource CSS chunks ONLY when ja, zh, or ko is selected
 * to keep the initial bundle lightweight.
 */
export async function ensureLocaleFonts(locale: SupportedLocale): Promise<void> {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
  if (loadedCjkFonts.has(locale)) return;

  try {
    if (locale === 'ja') {
      loadedCjkFonts.add('ja');
      await Promise.all([
        import('@fontsource/noto-sans-jp/400.css'),
        import('@fontsource/noto-sans-jp/500.css'),
      ]);
    } else if (locale === 'zh') {
      loadedCjkFonts.add('zh');
      await Promise.all([
        import('@fontsource/noto-sans-sc/400.css'),
        import('@fontsource/noto-sans-sc/500.css'),
        import('@fontsource/noto-serif-sc/400.css'),
        import('@fontsource/noto-serif-sc/600.css'),
      ]);
    } else if (locale === 'ko') {
      loadedCjkFonts.add('ko');
      await Promise.all([
        import('@fontsource/noto-sans-kr/400.css'),
        import('@fontsource/noto-sans-kr/500.css'),
        import('@fontsource/noto-serif-kr/400.css'),
        import('@fontsource/noto-serif-kr/600.css'),
      ]);
    }
  } catch {
    // Gracefully fall back to system CJK fonts in test/jsdom environments
  }
}

export const resources: Resource = {
  vi: {
    common: viCommon,
    menu: viMenu,
    cart: viCart,
    checkout: viCheckout,
    reservation: viReservation,
    account: viAccount,
    admin: viAdmin,
  },
  en: {
    common: enCommon,
    menu: enMenu,
    cart: enCart,
    checkout: enCheckout,
    reservation: enReservation,
    account: enAccount,
    admin: enAdmin,
  },
  ja: {
    common: jaCommon,
    menu: jaMenu,
    cart: jaCart,
    checkout: jaCheckout,
    reservation: jaReservation,
    account: jaAccount,
  },
  zh: {
    common: zhCommon,
    menu: zhMenu,
    cart: zhCart,
    checkout: zhCheckout,
    reservation: zhReservation,
    account: zhAccount,
  },
  ko: {
    common: koCommon,
    menu: koMenu,
    cart: koCart,
    checkout: koCheckout,
    reservation: koReservation,
    account: koAccount,
  },
  de: {
    common: deCommon,
    menu: deMenu,
    cart: deCart,
    checkout: deCheckout,
    reservation: deReservation,
    account: deAccount,
  },
  ru: {
    common: ruCommon,
    menu: ruMenu,
    cart: ruCart,
    checkout: ruCheckout,
    reservation: ruReservation,
    account: ruAccount,
  },
};

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: [...SUPPORTED_LOCALES],
    fallbackLng: ['en', DEFAULT_LOCALE],
    defaultNS: 'common',
    ns: ['common', 'menu', 'cart', 'checkout', 'reservation', 'account', 'admin'],
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'komorebi_locale',
      caches: ['localStorage'],
      convertDetectedLanguage: (lng) => normalizeLocale(lng),
    },
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  });

i18n.on('languageChanged', (lng) => {
  const normalized = normalizeLocale(lng);
  void ensureLocaleFonts(normalized);
});

void ensureLocaleFonts(normalizeLocale(i18n.resolvedLanguage ?? i18n.language));

export default i18n;
