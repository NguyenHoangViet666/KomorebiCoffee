export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 font-mono uppercase tracking-[0.16em] rounded-xs transition-colors duration-200 ease-expo focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-45 disabled:cursor-not-allowed min-h-[44px]';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-paper border border-accent hover:bg-ink hover:border-ink',
  secondary: 'bg-transparent text-ink border border-ink hover:bg-ink hover:text-paper',
  ghost: 'bg-transparent text-ink border border-line hover:border-ink hover:bg-surface',
  danger: 'bg-danger text-paper border border-danger hover:opacity-90',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'text-[11px] px-4 py-2 min-h-[40px]',
  md: 'text-xs px-6 py-3',
  lg: 'text-xs px-8 py-4',
};

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className = '',
): string {
  return `${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`.trim();
}
