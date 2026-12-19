import { useEffect, useState } from 'react';

/**
 * Shared motion tokens used across Motion (`motion/react`) and GSAP.
 * Dominant easing: expo out `cubic-bezier(0.16, 1, 0.3, 1)`.
 */
export const MOTION = {
  ease: {
    expo: [0.16, 1, 0.3, 1] as const,
    expoCss: 'cubic-bezier(0.16, 1, 0.3, 1)',
    gsapExpo: 'expo.out',
    gsapSmooth: 'power3.out',
  },
  duration: {
    micro: 0.2,
    microFast: 0.16,
    ui: 0.48,
    uiSlow: 0.6,
    showpiece: 0.95,
    showpieceLong: 1.35,
    admin: 0.24,
  },
  stagger: {
    chars: 0.032,
    lines: 0.08,
    items: 0.055,
  },
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useReducedMotionPref(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => prefersReducedMotion());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export const transitionUI = {
  duration: MOTION.duration.ui,
  ease: MOTION.ease.expo,
};

export const transitionMicro = {
  duration: MOTION.duration.micro,
  ease: MOTION.ease.expo,
};

export const transitionShowpiece = {
  duration: MOTION.duration.showpiece,
  ease: MOTION.ease.expo,
};
