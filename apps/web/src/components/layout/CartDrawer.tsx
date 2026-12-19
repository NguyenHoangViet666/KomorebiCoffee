import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, normalizeLocale } from '@komorebi/shared';
import { fetchPublicSettings } from '@/lib/api';
import { selectCartSubtotal, useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { Button } from '@/components/ui/EditorialPrimitives';
import { EmptyState } from '@/components/ui/EditorialIllustrations';

export function CartDrawer() {
  const { t, i18n } = useTranslation(['cart', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const navigate = useNavigate();
  const reduced = useReducedMotionPref();

  const open = useUIStore((s) => s.cartDrawerOpen);
  const setOpen = useUIStore((s) => s.setCartDrawerOpen);
  const pushToast = useUIStore((s) => s.pushToast);

  const items = useCartStore((s) => s.items);
  const dineInTable = useCartStore((s) => s.dineInTable);
  const subtotal = useCartStore(selectCartSubtotal);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const restoreItem = useCartStore((s) => s.restoreItem);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const handleRemove = (lineKey: string) => {
    const removed = removeItem(lineKey);
    if (!removed) return;
    pushToast({
      message: t('cart:removedToast', { name: removed.name }),
      actionLabel: t('common:actions.undo'),
      onAction: () => restoreItem(removed),
      durationMs: 5000,
    });
  };

  const freeThreshold = settings?.freeDeliveryThreshold ?? 200000;
  const remaining = Math.max(0, freeThreshold - subtotal);
  const progressPct = Math.min(100, Math.round((subtotal / Math.max(1, freeThreshold)) * 100));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[85] bg-ink/35 backdrop-blur-[2px] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={t('cart:title')}
        >
          <motion.aside
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: '0%' }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: reduced ? 0.2 : 0.48, ease: MOTION.ease.expo }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-surface border-l border-line shadow-overlay flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl text-ink">{t('cart:title')}</h2>
                {dineInTable && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent mt-0.5">
                    {t('common:dineIn.banner', { table: dineInTable.name })}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t('common:actions.close')}
                className="w-11 h-11 flex items-center justify-center text-ink-muted hover:text-ink"
              >
                <X size={18} strokeWidth={1.25} />
              </button>
            </div>

            {/* Free delivery indicator (non-dine-in) */}
            {!dineInTable && items.length > 0 && (
              <div className="px-6 py-3 bg-paper border-b border-line">
                <p className="font-mono text-[11px] text-ink-muted">
                  {remaining > 0
                    ? t('cart:freeDeliveryHint', { amount: formatVnd(remaining, locale) })
                    : t('cart:freeDeliveryUnlocked')}
                </p>
                <div className="mt-2 h-0.5 bg-line overflow-hidden">
                  <div
                    className="h-full bg-accent transition-all duration-500 ease-expo"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {items.length === 0 ? (
                <EmptyState
                  title={t('cart:emptyTitle')}
                  description={t('cart:emptyDesc')}
                  action={
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setOpen(false);
                        navigate('/menu');
                      }}
                    >
                      {t('cart:browseMenu')}
                    </Button>
                  }
                />
              ) : (
                <ul className="divide-y divide-line">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.lineKey}
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25 }}
                        className="py-4 flex gap-4"
                      >
                        <div className="w-16 h-20 bg-paper border border-line shrink-0 overflow-hidden">
                          {item.imageUrl && (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-base text-ink leading-snug">
                              {item.name}
                            </h3>
                            <button
                              type="button"
                              onClick={() => handleRemove(item.lineKey)}
                              aria-label={t('cart:remove')}
                              className="text-ink-muted hover:text-danger p-1"
                            >
                              <Trash2 size={14} strokeWidth={1.25} />
                            </button>
                          </div>

                          {item.selectedOptions.length > 0 && (
                            <p className="mt-1 text-xs text-ink-muted leading-relaxed">
                              {item.selectedOptions.map((o) => o.optionName).join(' · ')}
                            </p>
                          )}
                          {item.note && (
                            <p className="mt-0.5 text-xs italic text-ink-muted">“{item.note}”</p>
                          )}

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center border border-line">
                              <button
                                type="button"
                                aria-label="Decrease quantity"
                                onClick={() =>
                                  item.quantity === 1
                                    ? handleRemove(item.lineKey)
                                    : updateQuantity(item.lineKey, item.quantity - 1)
                                }
                                className="w-8 h-8 flex items-center justify-center hover:bg-paper"
                              >
                                <Minus size={13} strokeWidth={1.25} />
                              </button>
                              <span className="w-8 text-center font-mono text-xs tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                aria-label="Increase quantity"
                                onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-paper"
                              >
                                <Plus size={13} strokeWidth={1.25} />
                              </button>
                            </div>
                            <span className="font-mono text-xs text-ink tabular-nums">
                              {formatVnd(item.unitPrice * item.quantity, locale)}
                            </span>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="px-6 py-5 border-t border-line bg-paper space-y-4">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                    {t('cart:subtotal')}
                  </span>
                  <span className="font-mono text-lg text-ink tabular-nums">
                    {formatVnd(subtotal, locale)}
                  </span>
                </div>
                <Link
                  to="/checkout"
                  onClick={() => setOpen(false)}
                  className="block"
                >
                  <Button variant="primary" className="w-full">
                    {t('cart:checkoutCta')}
                  </Button>
                </Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
