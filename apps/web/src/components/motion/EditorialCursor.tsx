import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useReducedMotionPref } from '@/lib/motion';

/**
 * Editorial Desktop Custom Cursor (fine-pointer devices only, disabled in /admin & reduced motion).
 * Keeps native cursor on forms/standard controls while gliding a spring-damped satellite ring;
 * expands into a translucent editorial lens ("XEM", "THÊM", "MỞ", "CHỌN") over elements with `data-cursor`.
 * Uses direct DOM transforms inside RAF — zero React state churn on pointermove.
 */
export function EditorialCursor() {
  const { pathname } = useLocation();
  const reduced = useReducedMotionPref();
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const isDisabled = reduced || pathname.startsWith('/admin');

  useEffect(() => {
    if (isDisabled || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const ring = ringRef.current;
    const dot = dotRef.current;
    const labelEl = labelRef.current;
    if (!ring || !dot || !labelEl) return;

    const pos = { x: -120, y: -120 };
    const ringPos = { x: -120, y: -120 };
    let visible = false;
    let activeLabel = '';
    let isInteractive = false;
    let isPressed = false;
    let raf = 0;

    const applyVisualState = () => {
      if (!visible) {
        ring.style.opacity = '0';
        dot.style.opacity = '0';
        return;
      }

      ring.style.opacity = '1';
      dot.style.opacity = activeLabel ? '0' : '1';

      if (activeLabel) {
        ring.style.width = '76px';
        ring.style.height = '76px';
        ring.style.backgroundColor = 'rgba(63, 91, 74, 0.90)';
        ring.style.borderColor = 'rgba(63, 91, 74, 0.95)';
        labelEl.textContent = activeLabel;
        labelEl.style.opacity = '1';
      } else if (isInteractive) {
        const size = isPressed ? 32 : 42;
        ring.style.width = `${size}px`;
        ring.style.height = `${size}px`;
        ring.style.backgroundColor = 'rgba(63, 91, 74, 0.08)';
        ring.style.borderColor = 'rgba(63, 91, 74, 0.72)';
        labelEl.textContent = '';
        labelEl.style.opacity = '0';
      } else {
        const size = isPressed ? 22 : 28;
        ring.style.width = `${size}px`;
        ring.style.height = `${size}px`;
        ring.style.backgroundColor = 'transparent';
        ring.style.borderColor = 'rgba(28, 28, 26, 0.34)';
        labelEl.textContent = '';
        labelEl.style.opacity = '0';
      }
    };

    const inspectTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        activeLabel = '';
        isInteractive = false;
        applyVisualState();
        return;
      }
      const cursorHost = target.closest<HTMLElement>('[data-cursor]');
      const nextLabel = cursorHost?.getAttribute('data-cursor')?.trim() ?? '';
      const nextInteractive = Boolean(
        target.closest('a, button, [role="button"], input, select, textarea'),
      );
      if (nextLabel !== activeLabel || nextInteractive !== isInteractive) {
        activeLabel = nextLabel;
        isInteractive = nextInteractive;
        applyVisualState();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible) {
        ringPos.x = pos.x;
        ringPos.y = pos.y;
        visible = true;
      }
      inspectTarget(e.target);
    };

    const onLeave = () => {
      visible = false;
      applyVisualState();
    };

    const onDown = () => {
      isPressed = true;
      applyVisualState();
    };

    const onUp = () => {
      isPressed = false;
      applyVisualState();
      // Re-inspect element under pointer after modal/overlay transitions mount
      window.setTimeout(() => {
        if (visible) inspectTarget(document.elementFromPoint(pos.x, pos.y));
      }, 80);
    };

    const onScroll = () => {
      if (!visible) return;
      inspectTarget(document.elementFromPoint(pos.x, pos.y));
    };

    const loop = () => {
      ringPos.x += (pos.x - ringPos.x) * 0.16;
      ringPos.y += (pos.y - ringPos.y) * 0.16;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`;
      dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      raf = requestAnimationFrame(loop);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDisabled]);

  if (isDisabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          opacity: 0,
          width: 28,
          height: 28,
          transition:
            'width 0.32s cubic-bezier(0.16, 1, 0.3, 1), height 0.32s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.28s ease, border-color 0.28s ease, opacity 0.22s ease',
        }}
        className="hidden lg:flex pointer-events-none fixed top-0 left-0 z-[140] rounded-full border items-center justify-center will-change-transform backdrop-blur-[1px]"
      >
        <span
          ref={labelRef}
          style={{ opacity: 0, transition: 'opacity 0.2s ease' }}
          className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper select-none"
        />
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{ opacity: 0, transition: 'opacity 0.2s ease' }}
        className="hidden lg:block pointer-events-none fixed top-0 left-0 z-[141] w-1.5 h-1.5 rounded-full bg-accent will-change-transform"
      />
    </>
  );
}
