import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { fetchPublicSettings } from '@/lib/api';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { Header } from './Header';
import { MobileBottomNav } from './MobileBottomNav';
import { FullscreenMenu } from './FullscreenMenu';
import { CartDrawer } from './CartDrawer';
import { FlyToCartOverlay } from '@/components/motion/RevealPrimitives';
import { EditorialCursor } from '@/components/motion/EditorialCursor';

export function Footer() {
  const { t } = useTranslation('common');
  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  return (
    <footer className="border-t border-line bg-paper mt-24 md:mt-36 pb-24 md:pb-12">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-14 md:pt-20">
        <div className="grid grid-cols-4 md:grid-cols-12 gap-10 pb-14 border-b border-line">
          <div className="col-span-4 md:col-span-5 space-y-4">
            <div className="flex items-baseline gap-4">
              <span className="font-display text-3xl text-ink">Komorebi Coffee</span>
              <span aria-hidden="true" className="font-display text-sm text-ink-muted">
                木漏れ日
              </span>
            </div>
            <p className="text-sm text-ink-muted max-w-sm leading-relaxed">
              {t('brand.tagline')}
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              {t('footer.demoNotice')}
            </p>
          </div>

          <div className="col-span-2 md:col-span-3 space-y-3">
            <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              Index
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/menu" className="editorial-link text-ink hover:text-accent">
                  {t('nav.menu')}
                </Link>
              </li>
              <li>
                <Link to="/reservations" className="editorial-link text-ink hover:text-accent">
                  {t('nav.reservations')}
                </Link>
              </li>
              <li>
                <Link to="/account" className="editorial-link text-ink hover:text-accent">
                  {t('nav.account')}
                </Link>
              </li>
              <li>
                <Link to="/styleguide" className="editorial-link text-ink-muted hover:text-ink">
                  {t('nav.styleguide')}
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="editorial-link text-ink-muted hover:text-ink">
                  {t('nav.admin')}
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-2 md:col-span-3 space-y-2.5 text-sm">
            <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              {t('home.visitTitle')}
            </p>
            <p className="text-ink-muted">{settings?.address ?? '42 Lý Tự Trọng, Q.1, TP. HCM'}</p>
            <p className="font-mono text-xs text-ink">{settings?.phone ?? '028 3824 0918'}</p>
            <p className="font-mono text-xs text-ink-muted">
              {settings
                ? `${settings.openingHours.mon.open} — ${settings.openingHours.mon.close}`
                : '07:00 — 22:00'}
            </p>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-end items-start">
            <span
              aria-hidden="true"
              className="writing-vertical font-display text-2xl tracking-[0.35em] text-ink-muted/70"
            >
              木漏れ日
            </span>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
          <span>{t('footer.rights', { year: new Date().getFullYear() })}</span>
          <span>Saigon · 10.7769° N, 106.7009° E</span>
        </div>
      </div>
    </footer>
  );
}

export function StorefrontLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduced = useReducedMotionPref();
  const mountedRef = useRef(false);
  const showShojiCurtain = mountedRef.current && !reduced;

  useEffect(() => {
    mountedRef.current = true;
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:bg-ink focus:text-paper focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.16em]"
      >
        Skip to content
      </a>
      <Header />
      <FullscreenMenu />
      <CartDrawer />
      <FlyToCartOverlay />
      <EditorialCursor />

      {/* Tactile Shoji curtain & ink sweep on route navigation (skips initial mount owned by Preloader) */}
      {showShojiCurtain && (
        <>
          <motion.div
            key={`bar-${pathname}`}
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: 0 }}
            transition={{ duration: 0.68, ease: MOTION.ease.expo }}
            className="fixed top-0 inset-x-0 h-[2px] bg-accent origin-left z-[92] pointer-events-none"
          />
          <motion.div
            key={`shoji-${pathname}`}
            aria-hidden="true"
            initial={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 0.96 }}
            animate={{ clipPath: 'inset(0% 0% 100% 0%)', opacity: 0.96 }}
            transition={{ duration: 0.54, ease: MOTION.ease.expo }}
            className="fixed inset-0 bg-paper z-[91] pointer-events-none flex items-center justify-center border-b border-line"
          >
            <div className="flex items-center gap-3 text-ink-muted/70">
              <span className="font-display text-2xl tracking-[0.3em]">木漏れ日</span>
              <span className="w-6 h-6 border border-accent/60 text-accent font-display text-[10px] flex items-center justify-center">
                木
              </span>
            </div>
          </motion.div>
        </>
      )}

      <motion.main
        id="main-content"
        key={pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduced ? 0.16 : 0.42, ease: MOTION.ease.expo }}
        className="flex-1 pt-16"
      >
        {children}
      </motion.main>

      <Footer />
      <MobileBottomNav />
    </div>
  );
}
