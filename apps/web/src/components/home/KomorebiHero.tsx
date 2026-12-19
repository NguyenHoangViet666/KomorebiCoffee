import { lazy, Suspense, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGSAP } from '@gsap/react';
import type { PublicSettingsResponse } from '@/lib/api';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { Button } from '@/components/ui/EditorialPrimitives';
import { Magnetic } from '@/components/motion/Magnetic';

const KomorebiLightCanvas = lazy(() => import('@/components/motion/KomorebiLightCanvas'));

interface KomorebiHeroProps {
  settings?: PublicSettingsResponse;
  introDone: boolean;
}

export function KomorebiHero({ settings, introDone }: KomorebiHeroProps) {
  const { t } = useTranslation('common');
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotionPref();

  useGSAP(
    () => {
      if (!introDone || reduced || typeof window === 'undefined') return;

      let splitInstance: { revert: () => void } | null = null;
      let cancelled = false;

      void (async () => {
        try {
          const [{ default: gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
            import('gsap'),
            import('gsap/ScrollTrigger'),
            import('gsap/SplitText'),
          ]);
          if (cancelled || !rootRef.current || !titleRef.current) return;

          gsap.registerPlugin(ScrollTrigger, SplitText);

          splitInstance = new SplitText(titleRef.current, { type: 'chars' }) as unknown as {
            chars: HTMLElement[];
            revert: () => void;
          };
          const chars = (splitInstance as unknown as { chars: HTMLElement[] }).chars;

          const tl = gsap.timeline({ defaults: { ease: MOTION.ease.gsapExpo } });
          tl.from(chars, {
            yPercent: 115,
            opacity: 0,
            duration: 1.05,
            stagger: MOTION.stagger.chars,
          })
            .from(
              '.hero-meta-stagger',
              {
                y: 22,
                opacity: 0,
                duration: 0.85,
                stagger: 0.08,
              },
              '-=0.65',
            )
            .from(
              '.hero-plate-main',
              {
                clipPath: 'inset(14% 0% 0% 0%)',
                opacity: 0.35,
                duration: 1.25,
              },
              '-=0.82',
            )
            .from(
              '.hero-plate-main img',
              {
                scale: 1.12,
                duration: 1.4,
              },
              '<',
            )
            .from(
              '.hero-plate-side',
              {
                clipPath: 'inset(0% 0% 18% 0%)',
                y: 40,
                opacity: 0,
                duration: 1.15,
              },
              '-=0.95',
            );

          // Multi-layer scroll parallax on hero imagery
          gsap.to('.hero-plate-main img', {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: rootRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
          gsap.to('.hero-plate-side', {
            yPercent: -14,
            ease: 'none',
            scrollTrigger: {
              trigger: rootRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        } catch {
          // Graceful no-op in test environments without full GSAP DOM layout
        }
      })();

      return () => {
        cancelled = true;
        splitInstance?.revert();
      };
    },
    { scope: rootRef, dependencies: [introDone, reduced] },
  );

  return (
    <section
      ref={rootRef}
      className="relative overflow-hidden border-b border-line bg-paper pt-6 pb-12 md:pt-9 md:pb-16"
    >
      {/* Komorebi dappled sunlight WebGL shader layer */}
      <Suspense fallback={null}>
        <KomorebiLightCanvas />
      </Suspense>

      <div className="relative z-10 max-w-[1440px] mx-auto px-5 md:px-10">
        {/* Top magazine masthead rail */}
        <div className="hero-meta-stagger flex flex-wrap items-center justify-between gap-4 border-b border-line pb-3.5">
          <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
            {t('home.issueLabel')}
          </span>
          <div className="flex items-center gap-4 font-mono text-caption uppercase tracking-[0.2em]">
            {settings && (
              <span className="inline-flex items-center gap-2 text-ink">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    settings.isOpen ? 'bg-accent' : 'bg-danger'
                  }`}
                />
                {settings.isOpen ? t('status.open') : t('status.closed')} ·{' '}
                {settings.openingHours.mon.open}–{settings.openingHours.mon.close}
              </span>
            )}
          </div>
        </div>

        {/* Monumental editorial title row with broken-grid vertical kanji */}
        <div className="mt-6 md:mt-8 grid grid-cols-4 md:grid-cols-12 gap-6 items-start">
          <div className="col-span-4 md:col-span-10 overflow-hidden">
            <h1
              ref={titleRef}
              className="font-display text-display-xl text-ink select-none tracking-[-0.03em] leading-[0.88]"
            >
              Komorebi
            </h1>
          </div>
          <div className="hidden md:flex md:col-span-2 justify-end pt-2">
            <span
              aria-hidden="true"
              className="hero-meta-stagger writing-vertical font-display text-3xl lg:text-4xl tracking-[0.38em] text-accent/80"
            >
              木漏れ日
            </span>
          </div>
        </div>

        {/* Asymmetric broken-grid photography + manifesto + CTAs */}
        <div className="mt-6 md:mt-9 grid grid-cols-4 md:grid-cols-12 gap-6 md:gap-8 items-end">
          {/* Left editorial column: tagline & CTAs */}
          <div className="col-span-4 md:col-span-4 space-y-5 md:pb-4 order-2 md:order-1">
            <p className="hero-meta-stagger text-base md:text-lg text-ink leading-[1.7] max-w-sm">
              {t('brand.tagline')}
            </p>
            <div className="hero-meta-stagger flex flex-wrap gap-3">
              <Magnetic>
                <Link to="/menu">
                  <Button variant="primary" size="lg">
                    {t('home.ctaMenu')}
                  </Button>
                </Link>
              </Magnetic>
              <Magnetic>
                <Link to="/reservations">
                  <Button variant="secondary" size="lg">
                    {t('home.ctaReserve')}
                  </Button>
                </Link>
              </Magnetic>
            </div>
            <div className="hero-meta-stagger pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              <span>42 Lý Tự Trọng · Q.1</span>
              <span className="inline-flex items-center gap-1 text-ink">
                {t('home.scrollCue')}
                <ArrowDownRight size={13} strokeWidth={1.25} />
              </span>
            </div>
          </div>

          {/* Right asymmetric visual spread: main sunlit coffee plate + overlapping vertical matcha study */}
          <div className="col-span-4 md:col-span-8 relative order-1 md:order-2">
            <div className="grid grid-cols-4 md:grid-cols-12 gap-4 items-end">
              <figure
                data-cursor="XEM"
                className="hero-plate-main col-span-4 md:col-span-8 overflow-hidden"
              >
                <div className="aspect-[16/10] overflow-hidden bg-line/40 border border-line">
                  <img
                    src="/uploads/seed/editorial-hero.webp"
                    alt="Komorebi Coffee sunlit morning table"
                    loading="eager"
                    fetchPriority="high"
                    className="w-full h-full object-cover scale-[1.03]"
                  />
                </div>
                <figcaption className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                  Fig. 00 — Morning light across the Saigon counter
                </figcaption>
              </figure>

              <figure className="hero-plate-side hidden md:block md:col-span-4 md:-ml-10 relative z-10 mb-5 bg-paper p-2 border border-line shadow-overlay">
                <div className="aspect-[3/4] overflow-hidden bg-line/40">
                  <img
                    src="/uploads/seed/editorial-hero-side.webp"
                    alt="Hand-whisked ceremonial Uji matcha"
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                  Uji · First Harvest
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
