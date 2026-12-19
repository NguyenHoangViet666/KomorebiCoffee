import { useEffect, useRef, useState } from 'react';
import { Globe, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  normalizeLocale,
  type SupportedLocale,
} from '@komorebi/shared';
import { apiFetch } from '@/lib/api';

interface LanguageSwitcherProps {
  compact?: boolean;
  isAuthenticated?: boolean;
  onSelectComplete?: () => void;
}

export function LanguageSwitcher({
  compact = false,
  isAuthenticated = false,
  onSelectComplete,
}: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation('common');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const current = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const choose = async (locale: SupportedLocale) => {
    setOpen(false);
    await i18n.changeLanguage(locale);
    onSelectComplete?.();
    if (isAuthenticated) {
      void apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ locale }),
      }).catch(() => {});
    }
  };

  if (!compact) {
    // Full inline editorial selector (used inside FullscreenMenu)
    return (
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('lang.label')}>
        {SUPPORTED_LOCALES.map((loc) => {
          const active = loc === current;
          return (
            <button
              key={loc}
              type="button"
              onClick={() => void choose(loc)}
              aria-pressed={active}
              className={`px-3 py-2 min-h-[40px] border rounded-xs text-xs transition-colors duration-200 ${
                active
                  ? 'border-accent bg-accent text-paper'
                  : 'border-line text-ink hover:border-ink'
              }`}
            >
              {LOCALE_LABELS[loc]}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('lang.label')}
        className="inline-flex items-center gap-1.5 px-2.5 min-h-[44px] text-xs font-mono tracking-[0.08em] text-ink hover:text-accent transition-colors"
      >
        <Globe size={15} strokeWidth={1.25} />
        <span className="hidden lg:inline">{LOCALE_LABELS[current]}</span>
        <span className="lg:hidden uppercase">{current}</span>
        <ChevronDown
          size={13}
          strokeWidth={1.25}
          className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={t('lang.label')}
          className="absolute right-0 mt-1 w-44 bg-surface border border-line shadow-overlay py-1 z-50"
        >
          {SUPPORTED_LOCALES.map((loc) => {
            const active = loc === current;
            return (
              <li key={loc}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => void choose(loc)}
                  className={`w-full text-left px-3.5 py-2.5 text-sm flex items-center justify-between transition-colors ${
                    active
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-ink hover:bg-paper'
                  }`}
                >
                  <span>{LOCALE_LABELS[loc]}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] opacity-65">
                    {loc}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
