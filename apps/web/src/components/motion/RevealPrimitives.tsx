import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView } from 'motion/react';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { useUIStore } from '@/stores/uiStore';
import { useLenisVelocity } from './lenisContext';

export function LineReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-8% 0px' });
  const reduced = useReducedMotionPref();

  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <motion.div
        initial={reduced ? { opacity: 0 } : { y: '105%', opacity: 0 }}
        animate={inView ? { y: '0%', opacity: 1 } : undefined}
        transition={{
          duration: reduced ? 0.25 : MOTION.duration.showpiece,
          delay,
          ease: MOTION.ease.expo,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function ClipImage({
  src,
  alt,
  aspectClass = 'aspect-[4/5]',
  eager = false,
  className = '',
  hoverCaption,
  layoutId,
}: {
  src: string;
  alt: string;
  aspectClass?: string;
  eager?: boolean;
  className?: string;
  hoverCaption?: string;
  layoutId?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-6% 0px' });
  const reduced = useReducedMotionPref();

  return (
    <motion.div
      ref={ref}
      layoutId={layoutId}
      initial={
        reduced
          ? { opacity: 0 }
          : { clipPath: 'inset(12% 0% 0% 0%)', opacity: 0.4 }
      }
      animate={
        inView
          ? { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }
          : undefined
      }
      transition={{
        duration: reduced ? 0.25 : MOTION.duration.showpiece,
        ease: MOTION.ease.expo,
      }}
      className={`group relative overflow-hidden bg-line/40 ${aspectClass} ${className}`}
    >
      <motion.img
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        initial={reduced ? undefined : { scale: 1.1 }}
        animate={inView ? { scale: 1 } : undefined}
        transition={{
          duration: reduced ? 0.25 : MOTION.duration.showpieceLong,
          ease: MOTION.ease.expo,
        }}
        className="w-full h-full object-cover transition-transform duration-700 ease-expo group-hover:scale-[1.045]"
      />
      {hoverCaption && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5 bg-gradient-to-t from-ink/70 via-ink/25 to-transparent opacity-0 translate-y-2 transition-all duration-500 ease-expo group-hover:opacity-100 group-hover:translate-y-0">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-paper">
            {hoverCaption}
          </span>
        </div>
      )}
    </motion.div>
  );
}

export function CountUpNumber({
  value,
  formatter,
  className = '',
}: {
  value: number;
  formatter?: (n: number) => string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotionPref();
  const [display, setDisplay] = useState(reduced ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const duration = 850;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(Math.round(value * eased));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduced]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatter ? formatter(display) : display}
    </span>
  );
}

export function VelocityMarquee({ items }: { items: string[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const velocityRef = useLenisVelocity();
  const reduced = useReducedMotionPref();

  useEffect(() => {
    if (reduced) return;
    let x = 0;
    let raf = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, now - lastTime) / 1000;
      lastTime = now;
      const track = trackRef.current;
      if (track) {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          // Base drift + scroll velocity modulation
          const scrollBoost = (velocityRef.current || 0) * 1.4;
          const speed = 38 + Math.min(260, Math.abs(scrollBoost)) * (scrollBoost < -2 ? -1 : 1);
          x -= speed * dt;
          if (x <= -halfWidth) x += halfWidth;
          if (x > 0) x -= halfWidth;
          track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        }
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [reduced, velocityRef]);

  const doubled = [...items, ...items];

  return (
    <div
      aria-hidden="true"
      className="border-y border-line py-5 overflow-hidden select-none bg-paper"
    >
      <div ref={trackRef} className="flex w-max items-center will-change-transform">
        {doubled.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center shrink-0">
            <span className="font-display text-2xl md:text-4xl text-ink/85 px-6 md:px-10 tracking-tight">
              {label}
            </span>
            <span className="text-accent font-mono text-xs">·</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders parabolic flying thumbnails from clicked menu items into the active cart icon target.
 */
export function FlyToCartOverlay() {
  const particles = useUIStore((s) => s.flyParticles);
  const removeFlyParticle = useUIStore((s) => s.removeFlyParticle);
  const bumpCartIcon = useUIStore((s) => s.bumpCartIcon);
  const reduced = useReducedMotionPref();

  if (particles.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[120] overflow-hidden" aria-hidden="true">
      {particles.map((p) => {
        const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-cart-target]'));
        const visibleTarget = targets.find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        const rect = visibleTarget?.getBoundingClientRect();
        const toX = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
        const toY = rect ? rect.top + rect.height / 2 : 28;
        const midX = (p.fromX + toX) / 2;
        const midY = Math.min(p.fromY, toY) - 90;

        if (reduced) {
          setTimeout(() => {
            bumpCartIcon();
            removeFlyParticle(p.id);
          }, 50);
          return null;
        }

        return (
          <motion.div
            key={p.id}
            initial={{ x: p.fromX - 24, y: p.fromY - 24, scale: 1, opacity: 0.95 }}
            animate={{
              x: [p.fromX - 24, midX - 20, toX - 10],
              y: [p.fromY - 24, midY - 20, toY - 10],
              scale: [1, 0.72, 0.25],
              opacity: [0.95, 0.9, 0.15],
            }}
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            onAnimationComplete={() => {
              bumpCartIcon();
              removeFlyParticle(p.id);
            }}
            className="fixed top-0 left-0 w-12 h-14 border border-accent bg-surface overflow-hidden shadow-overlay"
          >
            {p.imageUrl ? (
              <img src={p.imageUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-accent-soft" />
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
