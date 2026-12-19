import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useUIStore } from '@/stores/uiStore';
import { transitionMicro, useReducedMotionPref } from '@/lib/motion';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-mono uppercase tracking-[0.16em] rounded-xs transition-colors duration-200 ease-expo focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px]';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-accent text-paper border border-accent hover:bg-ink hover:border-ink',
    secondary: 'bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper',
    ghost: 'bg-transparent text-ink border border-line hover:border-ink hover:bg-surface',
    danger: 'bg-danger text-paper border border-danger hover:opacity-90',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'text-[11px] px-4 py-2 min-h-[40px]',
    md: 'text-xs px-6 py-3',
    lg: 'text-xs px-8 py-4',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="inline-block w-3.5 h-3.5 border border-current border-t-transparent rounded-full animate-spin"
        />
      )}
      {children}
    </button>
  );
}

interface BadgeProps {
  tone?: 'neutral' | 'accent' | 'danger';
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  const tones = {
    neutral: 'border-line text-ink-muted bg-paper',
    accent: 'border-accent/35 text-accent bg-accent-soft',
    danger: 'border-danger/35 text-danger bg-danger/5',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 border rounded-xs font-mono text-[11px] uppercase tracking-[0.16em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function EditorialIndex({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <span className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
        {label}
      </span>
      <span className="h-px flex-1 bg-line" aria-hidden="true" />
    </div>
  );
}

export function FigureCaption({
  index,
  title,
  meta,
}: {
  index: string;
  title: string;
  meta?: string;
}) {
  return (
    <figcaption className="mt-2.5 flex items-baseline justify-between gap-3 border-t border-line pt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
      <span className="truncate">
        <span className="text-ink">{index}</span> — {title}
      </span>
      {meta && <span className="shrink-0 text-ink tabular-nums">{meta}</span>}
    </figcaption>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`bg-line/60 animate-pulse rounded-xs ${className}`}
    />
  );
}

export function RollingNumber({ value, className = '' }: { value: number; className?: string }) {
  const reduced = useReducedMotionPref();
  return (
    <span className={`inline-flex overflow-hidden h-[1.2em] leading-[1.2em] tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={reduced ? { opacity: 0 } : { y: '85%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { y: '-85%', opacity: 0 }}
          transition={transitionMicro}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transitionMicro}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={transitionMicro}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="confirm-dialog-title" className="font-display text-2xl text-ink">
              {title}
            </h3>
            <p className="mt-3 text-sm text-ink-muted leading-relaxed">{description}</p>
            <div className="mt-7 flex items-center justify-end gap-3">
              <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
                {cancelLabel}
              </Button>
              <Button
                variant={danger ? 'danger' : 'primary'}
                size="sm"
                onClick={onConfirm}
                loading={loading}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ToastViewport() {
  const toasts = useUIStore((s) => s.toasts);
  const dismissToast = useUIStore((s) => s.dismissToast);

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-[95] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={transitionMicro}
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3.5 border shadow-overlay text-sm ${
              t.variant === 'error'
                ? 'bg-surface border-danger text-danger'
                : 'bg-ink text-paper border-ink'
            }`}
          >
            <span className="leading-snug">{t.message}</span>
            <div className="flex items-center gap-2 shrink-0">
              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    t.onAction?.();
                    dismissToast(t.id);
                  }}
                  className="font-mono text-xs uppercase tracking-[0.16em] underline underline-offset-4 hover:opacity-80 px-1 py-1"
                >
                  {t.actionLabel}
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 p-1"
              >
                <X size={15} strokeWidth={1.25} />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
