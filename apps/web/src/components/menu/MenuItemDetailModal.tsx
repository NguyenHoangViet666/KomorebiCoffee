import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatVnd, normalizeLocale } from '@komorebi/shared';
import type { MenuItemDto } from '@/lib/api';
import { useCartStore, type CartSelectedOption } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { playAddToCartSound, triggerHaptic } from '@/lib/sound';
import { Badge, Button } from '@/components/ui/EditorialPrimitives';

interface MenuItemDetailModalProps {
  item: MenuItemDto | null;
  onClose: () => void;
}

export function MenuItemDetailModal({ item, onClose }: MenuItemDetailModalProps) {
  const { t, i18n } = useTranslation(['menu', 'cart', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const reduced = useReducedMotionPref();

  const addItem = useCartStore((s) => s.addItem);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const pushToast = useUIStore((s) => s.pushToast);
  const launchFlyToCart = useUIStore((s) => s.launchFlyToCart);

  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Initialize default selections when item changes
  useEffect(() => {
    if (!item) return;
    const defaults: Record<string, string[]> = {};
    for (const grp of item.optionGroups) {
      const defOpts = grp.options.filter((o) => o.isDefault).map((o) => o.id);
      if (defOpts.length > 0) {
        defaults[grp.id] = grp.selectionType === 'SINGLE' ? [defOpts[0]!] : defOpts;
      } else if (grp.isRequired && grp.options[0]) {
        defaults[grp.id] = [grp.options[0].id];
      } else {
        defaults[grp.id] = [];
      }
    }
    setSelectedByGroup(defaults);
    setQuantity(1);
    setNote('');
    setValidationError(null);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  const selectedOptions = useMemo<CartSelectedOption[]>(() => {
    if (!item) return [];
    const list: CartSelectedOption[] = [];
    for (const grp of item.optionGroups) {
      const ids = selectedByGroup[grp.id] ?? [];
      for (const id of ids) {
        const opt = grp.options.find((o) => o.id === id);
        if (opt) {
          list.push({
            optionId: opt.id,
            groupName: grp.name,
            optionName: opt.name,
            priceDelta: opt.priceDelta,
          });
        }
      }
    }
    return list;
  }, [item, selectedByGroup]);

  const unitPrice = useMemo(() => {
    if (!item) return 0;
    return item.basePrice + selectedOptions.reduce((sum, o) => sum + o.priceDelta, 0);
  }, [item, selectedOptions]);

  const toggleOption = (groupId: string, optionId: string, type: 'SINGLE' | 'MULTI', max: number) => {
    setValidationError(null);
    setSelectedByGroup((prev) => {
      const cur = prev[groupId] ?? [];
      if (type === 'SINGLE') {
        return { ...prev, [groupId]: [optionId] };
      }
      if (cur.includes(optionId)) {
        return { ...prev, [groupId]: cur.filter((id) => id !== optionId) };
      }
      if (max > 0 && cur.length >= max) {
        return prev;
      }
      return { ...prev, [groupId]: [...cur, optionId] };
    });
  };

  const handleSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!item || !item.isAvailable) return;

    // Validate required groups & minSelect
    for (const grp of item.optionGroups) {
      const count = (selectedByGroup[grp.id] ?? []).length;
      const minRequired = grp.isRequired ? Math.max(1, grp.minSelect) : grp.minSelect;
      if (count < minRequired) {
        setValidationError(t('menu:detail.requiredMissing'));
        return;
      }
    }

    addItem({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name,
      imageUrl: item.imageUrl,
      basePrice: item.basePrice,
      quantity,
      selectedOptions,
      note,
    });

    const rect = e.currentTarget.getBoundingClientRect();
    launchFlyToCart(rect.left + rect.width / 2, rect.top, item.imageUrl);
    playAddToCartSound(soundEnabled);
    triggerHaptic(15);
    pushToast({
      message: t('cart:addedToast', { name: item.name }),
      variant: 'success',
    });
    onClose();
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 420) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-[90] bg-ink/45 backdrop-blur-[2px] flex items-end md:items-center justify-center md:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
        >
          <motion.div
            drag={isMobile ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={isMobile ? handleDragEnd : undefined}
            initial={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: '100%' }
                  : { opacity: 0, y: 20, scale: 0.985 }
            }
            animate={reduced ? { opacity: 1 } : { y: 0, opacity: 1, scale: 1 }}
            exit={
              reduced
                ? { opacity: 0 }
                : isMobile
                  ? { y: '100%' }
                  : { opacity: 0, y: 12, scale: 0.985 }
            }
            transition={{ duration: reduced ? 0.18 : 0.44, ease: MOTION.ease.expo }}
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-3xl max-h-[90vh] bg-surface border border-line shadow-overlay flex flex-col md:grid md:grid-cols-12 overflow-hidden"
          >
            {/* Mobile drag handle */}
            <div className="md:hidden pt-3 pb-1 flex justify-center cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1 bg-line" aria-hidden="true" />
            </div>

            {/* Left plate: Shared-element image */}
            <div className="md:col-span-5 relative bg-paper border-b md:border-b-0 md:border-r border-line">
              <motion.div
                layoutId={`menu-img-${item.id}`}
                className="aspect-[16/10] md:aspect-auto md:h-full w-full overflow-hidden"
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className={`w-full h-full object-cover ${!item.isAvailable ? 'grayscale opacity-70' : ''}`}
                  />
                ) : (
                  <div className="w-full h-full bg-paper" />
                )}
              </motion.div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t('common:actions.close')}
                className="md:hidden absolute top-3 right-3 w-10 h-10 bg-surface/90 border border-line flex items-center justify-center text-ink"
              >
                <X size={18} strokeWidth={1.25} />
              </button>
            </div>

            {/* Right plate: Details + options */}
            <div className="md:col-span-7 flex flex-col max-h-[65vh] md:max-h-[85vh]">
              <div className="px-6 pt-5 pb-4 border-b border-line flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    {!item.isAvailable && (
                      <Badge tone="danger">{t('menu:soldOut')}</Badge>
                    )}
                    {item.tags.map((tag) => (
                      <Badge key={tag} tone={tag === 'bestseller' ? 'accent' : 'neutral'}>
                        {t(`menu:tags.${tag}`, { defaultValue: tag })}
                      </Badge>
                    ))}
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl text-ink leading-tight">
                    {item.name}
                  </h2>
                  <p className="mt-1 font-mono text-sm text-accent tabular-nums">
                    {formatVnd(item.basePrice, locale)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('common:actions.close')}
                  className="hidden md:flex w-10 h-10 items-center justify-center text-ink-muted hover:text-ink border border-transparent hover:border-line"
                >
                  <X size={18} strokeWidth={1.25} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                <p className="text-sm text-ink-muted leading-relaxed">{item.description}</p>

                {item.optionGroups.map((grp) => {
                  const selectedIds = selectedByGroup[grp.id] ?? [];
                  return (
                    <fieldset key={grp.id} className="space-y-2.5">
                      <div className="flex items-baseline justify-between border-b border-line pb-1.5">
                        <legend className="font-mono text-caption uppercase tracking-[0.18em] text-ink">
                          {grp.name}
                        </legend>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {grp.isRequired
                            ? t('menu:detail.required')
                            : grp.selectionType === 'MULTI' && grp.maxSelect > 1
                              ? t('menu:detail.maxSelect', { max: grp.maxSelect })
                              : t('menu:detail.optional')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {grp.options.map((opt) => {
                          const active = selectedIds.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!item.isAvailable}
                              onClick={() =>
                                toggleOption(grp.id, opt.id, grp.selectionType, grp.maxSelect)
                              }
                              aria-pressed={active}
                              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[44px] border text-left text-sm transition-colors ${
                                active
                                  ? 'border-accent bg-accent-soft text-ink'
                                  : 'border-line bg-paper text-ink hover:border-ink/60'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-4 h-4 border flex items-center justify-center shrink-0 ${
                                    active
                                      ? 'border-accent bg-accent text-paper'
                                      : 'border-ink-muted/50'
                                  }`}
                                >
                                  {active && <Check size={11} strokeWidth={2} />}
                                </span>
                                <span className="truncate">{opt.name}</span>
                              </span>
                              {opt.priceDelta > 0 && (
                                <span className="font-mono text-[11px] text-ink-muted shrink-0 tabular-nums">
                                  +{formatVnd(opt.priceDelta, locale)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}

                {/* Customer note */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="item-note-input"
                    className="block font-mono text-caption uppercase tracking-[0.18em] text-ink-muted"
                  >
                    {t('menu:detail.noteLabel')}
                  </label>
                  <input
                    id="item-note-input"
                    type="text"
                    maxLength={240}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t('menu:detail.notePlaceholder')}
                    disabled={!item.isAvailable}
                    className="w-full px-3.5 py-2.5 bg-paper border border-line text-sm text-ink placeholder:text-ink-muted/60 focus:border-accent focus:outline-none"
                  />
                </div>

                {validationError && (
                  <p className="text-xs font-mono text-danger">{validationError}</p>
                )}
              </div>

              {/* Sticky footer: Quantity + Add to bag */}
              <div className="px-6 py-4 border-t border-line bg-paper flex items-center justify-between gap-4 pb-safe">
                <div className="inline-flex items-center border border-line bg-surface">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={!item.isAvailable || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-11 flex items-center justify-center hover:bg-paper disabled:opacity-40"
                  >
                    <Minus size={14} strokeWidth={1.25} />
                  </button>
                  <span className="w-10 text-center font-mono text-sm tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!item.isAvailable || quantity >= 50}
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    className="w-11 h-11 flex items-center justify-center hover:bg-paper disabled:opacity-40"
                  >
                    <Plus size={14} strokeWidth={1.25} />
                  </button>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  disabled={!item.isAvailable}
                  onClick={handleSubmit}
                  className="flex-1 justify-between"
                >
                  <span>{item.isAvailable ? t('menu:addToCart') : t('menu:soldOut')}</span>
                  <span className="tabular-nums">{formatVnd(unitPrice * quantity, locale)}</span>
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
