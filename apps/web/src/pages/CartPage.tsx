import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, normalizeLocale } from '@komorebi/shared';
import { fetchPublicSettings } from '@/lib/api';
import { selectCartSubtotal, useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { Button, EditorialIndex } from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { EmptyState } from '@/components/ui/EditorialIllustrations';

export function CartPage() {
  const { t, i18n } = useTranslation(['cart', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const navigate = useNavigate();

  const items = useCartStore((s) => s.items);
  const dineInTable = useCartStore((s) => s.dineInTable);
  const subtotal = useCartStore(selectCartSubtotal);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const restoreItem = useCartStore((s) => s.restoreItem);
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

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

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <EditorialIndex label={t('common:nav.cart')} />
      <h1 className="mt-6 font-display text-h1 md:text-display text-ink">{t('cart:title')}</h1>

      {dineInTable && (
        <p className="mt-2 font-mono text-xs uppercase tracking-[0.18em] text-accent">
          {t('common:dineIn.banner', { table: dineInTable.name })}
        </p>
      )}

      {items.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={t('cart:emptyTitle')}
            description={t('cart:emptyDesc')}
            action={
              <Button variant="primary" onClick={() => navigate('/menu')}>
                {t('cart:browseMenu')}
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <ul className="lg:col-span-8 divide-y divide-line border-y border-line">
            {items.map((item) => (
              <li key={item.lineKey} className="py-5 flex gap-4 sm:gap-6">
                <div className="w-20 h-24 sm:w-24 sm:h-28 bg-paper border border-line shrink-0 overflow-hidden">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl text-ink">{item.name}</h2>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.lineKey)}
                      aria-label={t('cart:remove')}
                      className="w-10 h-10 -mr-2 flex items-center justify-center text-ink-muted hover:text-danger"
                    >
                      <Trash2 size={15} strokeWidth={1.25} />
                    </button>
                  </div>
                  {item.selectedOptions.length > 0 && (
                    <p className="mt-1 text-xs text-ink-muted">
                      {item.selectedOptions.map((o) => o.optionName).join(' · ')}
                    </p>
                  )}
                  {item.note && (
                    <p className="mt-1 text-xs italic text-ink-muted">“{item.note}”</p>
                  )}

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center border border-line bg-surface">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          item.quantity === 1
                            ? handleRemove(item.lineKey)
                            : updateQuantity(item.lineKey, item.quantity - 1)
                        }
                        className="w-10 h-10 flex items-center justify-center hover:bg-paper"
                      >
                        <Minus size={14} strokeWidth={1.25} />
                      </button>
                      <span className="w-10 text-center font-mono text-sm tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => updateQuantity(item.lineKey, item.quantity + 1)}
                        className="w-10 h-10 flex items-center justify-center hover:bg-paper"
                      >
                        <Plus size={14} strokeWidth={1.25} />
                      </button>
                    </div>
                    <span className="font-mono text-sm text-ink tabular-nums">
                      {formatVnd(item.unitPrice * item.quantity, locale)}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="lg:col-span-4 border border-line bg-surface p-6 space-y-5">
            {!dineInTable && (
              <div className="pb-4 border-b border-line">
                <p className="font-mono text-xs text-ink-muted">
                  {remaining > 0
                    ? t('cart:freeDeliveryHint', { amount: formatVnd(remaining, locale) })
                    : t('cart:freeDeliveryUnlocked')}
                </p>
              </div>
            )}

            <div className="flex items-baseline justify-between">
              <span className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                {t('cart:subtotal')}
              </span>
              <span className="font-mono text-xl text-ink tabular-nums">
                {formatVnd(subtotal, locale)}
              </span>
            </div>

            <Link to="/checkout" className={buttonClasses('primary', 'md', 'w-full')}>
              {t('cart:checkoutCta')}
            </Link>

            <Link to="/menu" className="block text-center">
              <span className="editorial-link font-mono text-xs uppercase tracking-[0.16em] text-ink-muted hover:text-ink">
                {t('cart:browseMenu')}
              </span>
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
