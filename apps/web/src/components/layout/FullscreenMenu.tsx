import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { fetchCurrentUser, fetchPublicSettings } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { LanguageSwitcher } from './LanguageSwitcher';

export function FullscreenMenu() {
  const { t } = useTranslation('common');
  const open = useUIStore((s) => s.fullscreenMenuOpen);
  const setOpen = useUIStore((s) => s.setFullscreenMenuOpen);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const toggleSound = useUIStore((s) => s.toggleSound);
  const reduced = useReducedMotionPref();

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const primaryLinks = [
    { index: '01', to: '/', label: t('nav.home') },
    { index: '02', to: '/menu', label: t('nav.menu') },
    { index: '03', to: '/reservations', label: t('nav.reservations') },
    { index: '04', to: '/cart', label: t('nav.cart') },
    { index: '05', to: '/account', label: t('nav.account') },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Editorial Navigation"
          initial={reduced ? { opacity: 0 } : { clipPath: 'inset(0% 0% 100% 0%)' }}
          animate={reduced ? { opacity: 1 } : { clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={reduced ? { opacity: 0 } : { clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: reduced ? 0.2 : 0.62, ease: MOTION.ease.expo }}
          className="fixed inset-0 z-[90] bg-paper text-ink overflow-y-auto"
        >
          <div className="min-h-full max-w-[1440px] mx-auto px-6 md:px-12 py-6 flex flex-col justify-between">
            {/* Top row */}
            <div className="flex items-center justify-between border-b border-line pb-5">
              <div className="flex items-center gap-4">
                <span className="font-display text-2xl">Komorebi</span>
                <span aria-hidden="true" className="font-display text-sm text-ink-muted">
                  木漏れ日
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('nav.closeMenu')}
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] px-3 min-h-[44px] border border-line hover:border-ink transition-colors"
              >
                <span>{t('actions.close')}</span>
                <X size={16} strokeWidth={1.25} />
              </button>
            </div>

            {/* Main asymmetric editorial columns */}
            <div className="my-10 grid grid-cols-4 md:grid-cols-12 gap-10 items-start">
              <nav className="col-span-4 md:col-span-7 flex flex-col divide-y divide-line">
                {primaryLinks.map((item, idx) => (
                  <div key={item.to} className="overflow-hidden py-4 md:py-5">
                    <motion.div
                      initial={reduced ? { opacity: 0 } : { y: '100%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{
                        duration: reduced ? 0.2 : 0.55,
                        delay: reduced ? 0 : 0.08 + idx * 0.06,
                        ease: MOTION.ease.expo,
                      }}
                    >
                      <Link
                        to={item.to}
                        onClick={() => setOpen(false)}
                        className="group flex items-baseline gap-5 text-ink hover:text-accent transition-colors"
                      >
                        <span className="font-mono text-xs text-ink-muted">{item.index}</span>
                        <span className="font-display text-4xl sm:text-5xl md:text-6xl tracking-tight group-hover:translate-x-2 transition-transform duration-300 ease-expo">
                          {item.label}
                        </span>
                      </Link>
                    </motion.div>
                  </div>
                ))}
              </nav>

              <div className="col-span-4 md:col-span-5 md:pl-8 md:border-l border-line space-y-8">
                {/* Language selector */}
                <div>
                  <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted mb-3">
                    {t('lang.label')}
                  </p>
                  <LanguageSwitcher
                    isAuthenticated={Boolean(authData?.user)}
                    onSelectComplete={() => {}}
                  />
                </div>

                {/* Sound toggle */}
                <div>
                  <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted mb-3">
                    {t('sound.toggle')}
                  </p>
                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-pressed={soundEnabled}
                    className="inline-flex items-center gap-3 px-4 py-2.5 min-h-[44px] border border-line hover:border-ink text-xs font-mono uppercase tracking-[0.16em]"
                  >
                    {soundEnabled ? (
                      <Volume2 size={16} strokeWidth={1.25} className="text-accent" />
                    ) : (
                      <VolumeX size={16} strokeWidth={1.25} />
                    )}
                    <span>{soundEnabled ? t('sound.on') : t('sound.off')}</span>
                  </button>
                </div>

                {/* Hours & secondary pages */}
                {settings && (
                  <div className="border-t border-line pt-6 space-y-2 text-sm">
                    <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
                      {t('home.hoursHeading')}
                    </p>
                    <p className="font-mono text-xs text-ink">
                      {settings.openingHours.mon.open} — {settings.openingHours.mon.close} ·{' '}
                      <span className={settings.isOpen ? 'text-accent' : 'text-danger'}>
                        {settings.isOpen ? t('status.open') : t('status.closed')}
                      </span>
                    </p>
                    <p className="text-ink-muted text-sm">{settings.address}</p>
                    <p className="font-mono text-xs text-ink-muted">{settings.phone}</p>
                  </div>
                )}

                <div className="border-t border-line pt-5 flex flex-wrap gap-6 font-mono text-xs uppercase tracking-[0.16em]">
                  <Link
                    to="/styleguide"
                    onClick={() => setOpen(false)}
                    className="editorial-link text-ink-muted hover:text-ink"
                  >
                    {t('nav.styleguide')}
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setOpen(false)}
                    className="editorial-link text-ink-muted hover:text-ink"
                  >
                    {t('nav.admin')}
                  </Link>
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              <span>{t('brand.name')}</span>
              <span aria-hidden="true">木漏れ日</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
