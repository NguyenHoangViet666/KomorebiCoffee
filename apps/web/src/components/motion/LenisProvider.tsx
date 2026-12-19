import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotionPref } from '@/lib/motion';
import { VelocityContext } from './lenisContext';

/**
 * Smooth scrolling via Lenis synchronized with GSAP ScrollTrigger.
 * Disabled automatically inside /admin (per spec 7.6) and under prefers-reduced-motion.
 */
export function LenisProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduced = useReducedMotionPref();
  const velocityRef = useRef(0);
  const lenisRef = useRef<{ scrollTo: (target: number, opts?: { immediate?: boolean }) => void } | null>(
    null,
  );
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (isAdmin || reduced || typeof window === 'undefined') {
      velocityRef.current = 0;
      return;
    }

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      try {
        const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] = await Promise.all([
          import('lenis'),
          import('gsap'),
          import('gsap/ScrollTrigger'),
        ]);
        if (cancelled) return;

        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
          duration: 1.05,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.4,
        });
        lenisRef.current = lenis;

        lenis.on('scroll', (e: { velocity: number }) => {
          velocityRef.current = e.velocity;
          ScrollTrigger.update();
        });

        const tick = (time: number) => {
          lenis.raf(time * 1000);
        };
        gsap.ticker.add(tick);
        gsap.ticker.lagSmoothing(0);

        cleanup = () => {
          gsap.ticker.remove(tick);
          lenis.destroy();
          lenisRef.current = null;
          velocityRef.current = 0;
        };
      } catch {
        // Fallback smoothly to native scrolling if dynamic import fails in test env
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [isAdmin, reduced]);

  return <VelocityContext.Provider value={velocityRef}>{children}</VelocityContext.Provider>;
}
