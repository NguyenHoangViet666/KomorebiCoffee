import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { MOTION, useReducedMotionPref } from '@/lib/motion';

const SESSION_KEY = 'komorebi_intro_seen_v2';

interface PreloaderProps {
  onComplete: () => void;
}

function OdometerDigit({ digit }: { digit: number }) {
  return (
    <span className="relative inline-block h-[1em] w-[0.65em] overflow-hidden align-top">
      <span
        className="flex flex-col transition-transform duration-300 ease-expo will-change-transform"
        style={{ transform: `translate3d(0, -${digit}em, 0)` }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="h-[1em] leading-none block text-center">
            {n}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * Komorebi Preloader 2.0 (sessionStorage gated, <= 2.6s):
 * - Monumental Shippori Mincho "木漏れ日" revealed via horizontal ink-wash wipe + hanko seal stamp
 * - Vertical rolling odometer asset readiness counter (000 -> 100)
 * - Exits via split Shoji sliding doors parting outward to seamlessly unveil the Hero
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const { t } = useTranslation('common');
  const reduced = useReducedMotionPref();

  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (window.location.pathname.startsWith('/admin')) return false;
    try {
      return !sessionStorage.getItem(SESSION_KEY);
    } catch {
      return false;
    }
  });

  const [progress, setProgress] = useState(0);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore storage failure
    }
    setVisible(false);
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    if (reduced) {
      const quick = setTimeout(finish, 260);
      return () => clearTimeout(quick);
    }

    let cancelled = false;
    let target = 24;
    let current = 0;

    const fontPromise =
      typeof document !== 'undefined' && document.fonts
        ? document.fonts.ready.then(() => {
            target = Math.max(target, 68);
          })
        : Promise.resolve().then(() => {
            target = Math.max(target, 68);
          });

    const heroImgPromise = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        target = 100;
        resolve();
      };
      img.onerror = () => {
        target = 100;
        resolve();
      };
      img.src = '/uploads/seed/editorial-hero.webp';
      setTimeout(() => {
        target = 100;
        resolve();
      }, 1300);
    });

    void Promise.all([fontPromise, heroImgPromise]).then(() => {
      target = 100;
    });

    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const timeFloor = Math.min(100, Math.floor((elapsed / 1750) * 100));
      const goal = Math.min(target, Math.max(timeFloor, 15));
      current += (goal - current) * 0.18;
      if (goal >= 99 && elapsed > 1150) {
        current = 100;
      }
      setProgress(Math.min(100, Math.round(current)));
      if (current >= 100 || elapsed >= 2350) {
        setProgress(100);
        setTimeout(() => {
          if (!cancelled) finish();
        }, 160);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const maxTimer = setTimeout(() => {
      if (!cancelled) finish();
    }, 2600);

    const onKey = () => finish();
    window.addEventListener('keydown', onKey, { once: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(maxTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, reduced, finish, onComplete]);

  const padded = String(progress).padStart(3, '0');
  const d0 = Number(padded[0]);
  const d1 = Number(padded[1]);
  const d2 = Number(padded[2]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="presentation"
          onClick={finish}
          initial={{ opacity: 1 }}
          exit={{
            opacity: 1,
            transition: { duration: reduced ? 0.2 : 0.85 },
          }}
          className="fixed inset-0 z-[150] pointer-events-auto cursor-pointer select-none overflow-hidden"
        >
          {/* Left Shoji sliding door */}
          <motion.div
            aria-hidden="true"
            initial={{ x: '0%' }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.2 } }
                : {
                    x: '-102%',
                    transition: { duration: 0.82, ease: MOTION.ease.expo },
                  }
            }
            className="absolute inset-y-0 left-0 w-1/2 bg-paper border-r border-line"
          />

          {/* Right Shoji sliding door */}
          <motion.div
            aria-hidden="true"
            initial={{ x: '0%' }}
            exit={
              reduced
                ? { opacity: 0, transition: { duration: 0.2 } }
                : {
                    x: '102%',
                    transition: { duration: 0.82, ease: MOTION.ease.expo },
                  }
            }
            className="absolute inset-y-0 right-0 w-1/2 bg-paper border-l border-line"
          />

          {/* Foreground ritual typography & odometer — fades swiftly as Shoji doors part */}
          <motion.div
            initial={{ opacity: 1 }}
            exit={{
              opacity: 0,
              scale: reduced ? 1 : 0.96,
              transition: { duration: 0.32, ease: MOTION.ease.expo },
            }}
            className="relative z-10 h-full w-full flex flex-col justify-between p-6 md:p-12 text-ink"
          >
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="font-mono text-caption uppercase tracking-[0.22em] text-ink-muted">
                Komorebi Coffee
              </span>
              <span className="font-mono text-caption uppercase tracking-[0.22em] text-ink-muted">
                {t('preloader.skip')}
              </span>
            </div>

            {/* Center ink-wash calligraphic Mincho reveal + hanko stamp */}
            <div className="flex flex-col items-center justify-center gap-6">
              <div className="relative flex items-center gap-5">
                <motion.span
                  aria-hidden="true"
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.2, letterSpacing: '0.42em' }
                  }
                  animate={{
                    clipPath: 'inset(0% 0% 0% 0%)',
                    opacity: 1,
                    letterSpacing: '0.26em',
                  }}
                  transition={{ duration: reduced ? 0.2 : 1.15, ease: MOTION.ease.expo }}
                  className="font-display text-5xl sm:text-6xl md:text-7xl text-ink select-none"
                >
                  木漏れ日
                </motion.span>

                {/* Subtle Japanese hanko stamp */}
                <motion.span
                  aria-hidden="true"
                  initial={reduced ? { opacity: 0 } : { scale: 1.8, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: -3 }}
                  transition={{ duration: 0.55, delay: 0.45, ease: MOTION.ease.expo }}
                  className="w-8 h-8 border border-accent text-accent font-display text-xs flex items-center justify-center shrink-0"
                >
                  木
                </motion.span>
              </div>

              {/* Expanding sunlit ink progress rule */}
              <div className="w-48 sm:w-64 h-px bg-line overflow-hidden relative">
                <div
                  className="absolute inset-y-0 left-0 bg-accent transition-all duration-150 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.25, ease: MOTION.ease.expo }}
                className="font-mono text-[11px] uppercase tracking-[0.32em] text-ink-muted"
              >
                KO · MO · RE · BI
              </motion.p>
            </div>

            <div className="flex items-end justify-between border-t border-line pt-4">
              <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
                Saigon · Est. 2026
              </span>
              <span className="font-mono text-3xl md:text-5xl text-ink tabular-nums leading-none flex items-center">
                <OdometerDigit digit={d0} />
                <OdometerDigit digit={d1} />
                <OdometerDigit digit={d2} />
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
