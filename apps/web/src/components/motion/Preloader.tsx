import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { MOTION, useReducedMotionPref } from '@/lib/motion';

const SESSION_KEY = 'komorebi_intro_seen_v1';

interface PreloaderProps {
  onComplete: () => void;
}

/**
 * Editorial first-visit Preloader (sessionStorage gated):
 * - Washi paper background with SVG stroke-dashoffset drawing "木漏れ日"
 * - Real asset readiness counter (000 -> 100) tracking document.fonts + hero image
 * - Max duration 2.8s, click or press any key to skip immediately
 * - Exits with upward clip-path curtain reveal into Hero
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
      const quick = setTimeout(finish, 350);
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
      }, 1400);
    });

    void Promise.all([fontPromise, heroImgPromise]).then(() => {
      target = 100;
    });

    const startTime = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const timeFloor = Math.min(100, Math.floor((elapsed / 1950) * 100));
      const goal = Math.min(target, Math.max(timeFloor, 15));
      current += (goal - current) * 0.16;
      if (goal >= 99 && elapsed > 1250) {
        current = 100;
      }
      setProgress(Math.min(100, Math.round(current)));
      if (current >= 100 || elapsed >= 2550) {
        setProgress(100);
        setTimeout(() => {
          if (!cancelled) finish();
        }, 180);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // Hard safety cap <= 2.8s per spec 7.4
    const maxTimer = setTimeout(() => {
      if (!cancelled) finish();
    }, 2750);

    const onKey = () => finish();
    window.addEventListener('keydown', onKey, { once: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(maxTimer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible, reduced, finish, onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="presentation"
          onClick={finish}
          initial={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={
            reduced
              ? { opacity: 0 }
              : {
                  clipPath: 'inset(0% 0% 100% 0%)',
                  transition: { duration: 0.72, ease: MOTION.ease.expo },
                }
          }
          className="fixed inset-0 z-[150] bg-paper text-ink flex flex-col justify-between p-6 md:p-12 cursor-pointer select-none"
        >
          <div className="flex items-center justify-between border-b border-line pb-4">
            <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              Komorebi Coffee
            </span>
            <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              {t('preloader.skip')}
            </span>
          </div>

          {/* Hand-crafted minimalist calligraphic stroke paths for 木漏れ日 */}
          <div className="flex flex-col items-center justify-center gap-6">
            <svg
              viewBox="0 0 420 110"
              className="w-[260px] sm:w-[340px] md:w-[400px] text-ink"
              fill="none"
              aria-hidden="true"
            >
              {/* 木 (Tree) */}
              <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <motion.path
                  d="M26 42 H82 M54 18 V92 M54 44 C46 60 34 74 22 84 M54 44 C64 60 76 74 88 84"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1, opacity: 0.25 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 1.05, ease: MOTION.ease.expo }}
                />
                {/* 漏 (Filter / leak through) */}
                <motion.path
                  d="M118 28 L128 36 M114 52 L126 58 M116 86 L128 68 M142 22 H188 V38 H142 M142 22 C142 54 139 74 132 90 M150 48 H188 M169 48 V88 M152 62 H184 V86"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1, opacity: 0.25 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 1.15, delay: 0.18, ease: MOTION.ease.expo }}
                />
                {/* れ (Hiragana re) */}
                <motion.path
                  d="M236 22 V88 M218 44 L244 36 L220 74 C236 52 254 38 264 38 C272 38 270 64 268 76 C267 84 274 86 286 78"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1, opacity: 0.25 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 1.05, delay: 0.34, ease: MOTION.ease.expo }}
                />
                {/* 日 (Sun) */}
                <motion.path
                  d="M326 24 H378 V88 H326 Z M326 56 H378"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1, opacity: 0.25 }}
                  animate={{ strokeDashoffset: 0, opacity: 1 }}
                  transition={{ duration: 0.9, delay: 0.48, ease: MOTION.ease.expo }}
                />
              </g>
            </svg>
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-ink-muted">
              KO · MO · RE · BI
            </p>
          </div>

          <div className="flex items-end justify-between border-t border-line pt-4">
            <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              Saigon · Est. 2026
            </span>
            <span className="font-mono text-3xl md:text-5xl text-ink tabular-nums leading-none">
              {String(progress).padStart(3, '0')}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
