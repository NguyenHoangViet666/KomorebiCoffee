import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { LayoutGrid, List, Plus, Search, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, MENU_TAGS, normalizeLocale, type MenuTag } from '@komorebi/shared';
import { fetchMenu, type MenuItemDto } from '@/lib/api';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { playAddToCartSound, triggerHaptic } from '@/lib/sound';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
import { Magnetic } from '@/components/motion/Magnetic';
import {
  Badge,
  Button,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { EmptyState, ErrorState } from '@/components/ui/EditorialIllustrations';
import { MenuItemDetailModal } from '@/components/menu/MenuItemDetailModal';

export function MenuPage() {
  const { t, i18n } = useTranslation(['menu', 'cart', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const reduced = useReducedMotionPref();

  const viewMode = useUIStore((s) => s.menuViewMode);
  const setViewMode = useUIStore((s) => s.setMenuViewMode);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const pushToast = useUIStore((s) => s.pushToast);
  const launchFlyToCart = useUIStore((s) => s.launchFlyToCart);
  const addItem = useCartStore((s) => s.addItem);

  const [search, setSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<MenuTag[]>([]);
  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('');
  const [selectedItem, setSelectedItem] = useState<MenuItemDto | null>(null);

  // Desktop spring-inertia + velocity-tilt floating photo preview in Paper-List mode
  const [hoveredPreview, setHoveredPreview] = useState<{
    imageUrl: string;
    name: string;
  } | null>(null);
  const previewCardRef = useRef<HTMLDivElement>(null);
  const previewTargetRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    if (viewMode !== 'list' || reduced) return;
    let curX = previewTargetRef.current.x;
    let curY = previewTargetRef.current.y;
    let curRot = 0;
    let raf = 0;

    const tick = () => {
      const target = previewTargetRef.current;
      const el = previewCardRef.current;
      if (el && target.active) {
        const dx = target.x - curX;
        curX += dx * 0.16;
        curY += (target.y - curY) * 0.16;
        const targetRot = Math.max(-7, Math.min(7, dx * 0.22));
        curRot += (targetRot - curRot) * 0.14;
        const clampedX = Math.min(window.innerWidth - 220, curX + 26);
        const clampedY = Math.max(84, Math.min(window.innerHeight - 260, curY - 110));
        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) rotate(${curRot.toFixed(2)}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewMode, reduced]);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['menu', locale],
    queryFn: () => fetchMenu(locale),
    staleTime: 60_000,
  });

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();

    return data.categories
      .map((cat) => {
        const items = cat.items.filter((item) => {
          const matchesQuery =
            !q ||
            item.name.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q) ||
            item.tags.some((tg) => tg.toLowerCase().includes(q));
          const matchesTags =
            selectedTags.length === 0 ||
            selectedTags.every((tag) => item.tags.includes(tag));
          return matchesQuery && matchesTags;
        });
        return { ...cat, items };
      })
      .filter((cat) => cat.items.length > 0);
  }, [data, search, selectedTags]);

  const totalMatchingCount = useMemo(
    () => filteredCategories.reduce((sum, c) => sum + c.items.length, 0),
    [filteredCategories],
  );

  // Scroll spy for sticky desktop category bar
  useEffect(() => {
    if (filteredCategories.length === 0) return;
    if (!activeCategorySlug && filteredCategories[0]) {
      setActiveCategorySlug(filteredCategories[0].slug);
    }

    const onScroll = () => {
      const offset = 190;
      let current = filteredCategories[0]?.slug ?? '';
      for (const cat of filteredCategories) {
        const el = sectionRefs.current[cat.slug];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) {
          current = cat.slug;
        }
      }
      setActiveCategorySlug(current);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [filteredCategories, activeCategorySlug]);

  const scrollToCategory = (slug: string) => {
    setActiveCategorySlug(slug);
    const el = sectionRefs.current[slug];
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 148;
    window.scrollTo({ top: Math.max(0, y), behavior: reduced ? 'auto' : 'smooth' });
  };

  const toggleTag = (tag: MenuTag) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag],
    );
  };

  const handleQuickAdd = (e: React.MouseEvent<HTMLButtonElement>, item: MenuItemDto) => {
    e.stopPropagation();
    if (!item.isAvailable) return;

    // If item has required option groups without defaults, open detail modal; otherwise add with defaults directly!
    const defaultOptions = item.optionGroups.flatMap((grp) => {
      const def = grp.options.find((o) => o.isDefault) ?? (grp.isRequired ? grp.options[0] : undefined);
      return def
        ? [
            {
              optionId: def.id,
              groupName: grp.name,
              optionName: def.name,
              priceDelta: def.priceDelta,
            },
          ]
        : [];
    });

    addItem({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name,
      imageUrl: item.imageUrl,
      basePrice: item.basePrice,
      quantity: 1,
      selectedOptions: defaultOptions,
    });

    const rect = e.currentTarget.getBoundingClientRect();
    launchFlyToCart(rect.left + rect.width / 2, rect.top + rect.height / 2, item.imageUrl);
    playAddToCartSound(soundEnabled);
    triggerHaptic(15);
    pushToast({
      message: t('cart:addedToast', { name: item.name }),
      variant: 'success',
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-10 md:pt-16 pb-16">
      {/* Masthead */}
      <EditorialIndex label={t('menu:eyebrow')} />

      <div className="mt-8 grid grid-cols-4 md:grid-cols-12 gap-6 items-end pb-10 border-b border-line">
        <div className="col-span-4 md:col-span-7">
          <h1 className="font-display text-display text-ink leading-[0.95]">
            {t('menu:title')}
          </h1>
          <p className="mt-4 text-body text-ink-muted max-w-xl">{t('menu:subtitle')}</p>
        </div>

        {/* Search + View Toggle */}
        <div className="col-span-4 md:col-span-5 flex flex-col lg:flex-row gap-3 lg:justify-end">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={15}
              strokeWidth={1.25}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('menu:searchPlaceholder')}
              aria-label={t('menu:searchPlaceholder')}
              className="w-full pl-10 pr-9 min-h-[44px] bg-surface border border-line text-sm text-ink placeholder:text-ink-muted/65 focus:border-accent focus:outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
              >
                <X size={14} strokeWidth={1.25} />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Menu view mode"
            className="grid grid-cols-2 lg:inline-flex border border-line bg-surface shrink-0 w-full lg:w-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] font-mono text-[11px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors ${
                viewMode === 'grid' ? 'bg-accent text-paper' : 'text-ink hover:bg-paper'
              }`}
            >
              <LayoutGrid size={14} strokeWidth={1.25} />
              <span>{t('menu:viewGrid')}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[44px] font-mono text-[11px] uppercase tracking-[0.14em] whitespace-nowrap border-l border-line transition-colors ${
                viewMode === 'list' ? 'bg-accent text-paper' : 'text-ink hover:bg-paper'
              }`}
            >
              <List size={14} strokeWidth={1.25} />
              <span>{t('menu:viewList')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tag filters + count */}
      <div className="py-4 border-b border-line flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {MENU_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                aria-pressed={active}
                className={`px-3 py-1.5 min-h-[36px] border rounded-xs font-mono text-[11px] uppercase tracking-[0.16em] transition-colors ${
                  active
                    ? 'border-accent bg-accent text-paper'
                    : 'border-line bg-paper text-ink-muted hover:border-ink hover:text-ink'
                }`}
              >
                {t(`menu:tags.${tag}`)}
              </button>
            );
          })}
          {(selectedTags.length > 0 || search) && (
            <button
              type="button"
              onClick={() => {
                setSelectedTags([]);
                setSearch('');
              }}
              className="px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-danger underline underline-offset-4"
            >
              {t('menu:clearFilters')}
            </button>
          )}
        </div>

        <span className="font-mono text-xs text-ink-muted tabular-nums">
          {t('menu:itemCount', { count: totalMatchingCount })}
        </span>
      </div>

      {/* Sticky Category Navigation Rail (scroll spy on desktop, horizontal scroll on mobile) */}
      {!isLoading && filteredCategories.length > 0 && (
        <nav
          aria-label="Menu Categories"
          className="sticky top-16 z-30 -mx-5 px-5 md:-mx-10 md:px-10 py-3 bg-paper/95 backdrop-blur-md border-b border-line overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 md:gap-6 min-w-max">
            {filteredCategories.map((cat, idx) => {
              const active = activeCategorySlug === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => scrollToCategory(cat.slug)}
                  className={`relative py-2 px-2.5 md:px-1 min-h-[40px] font-mono text-xs uppercase tracking-[0.16em] transition-colors whitespace-nowrap ${
                    active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span className="opacity-50 mr-1.5">{String(idx + 1).padStart(2, '0')}</span>
                  <span>{cat.name}</span>
                  {active && (
                    <motion.span
                      layoutId="active-category-underline"
                      transition={{ duration: 0.35, ease: MOTION.ease.expo }}
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Body states */}
      {isLoading ? (
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-[4/5] w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="mt-12">
          <ErrorState
            title={t('common:errors.genericTitle')}
            description={t('common:errors.genericDesc')}
            action={
              <Button variant="secondary" onClick={() => void refetch()}>
                {t('common:actions.retry')}
              </Button>
            }
          />
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="mt-12">
          <EmptyState
            title={t('menu:emptySearchTitle')}
            description={t('menu:emptySearchDesc')}
            illustration="leaf"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setSelectedTags([]);
                }}
              >
                {t('menu:clearFilters')}
              </Button>
            }
          />
        </div>
      ) : (
        <LayoutGroup>
          <div className="mt-12 space-y-20 md:space-y-28">
            {filteredCategories.map((cat, catIdx) => (
              <section
                key={cat.id}
                ref={(el) => {
                  sectionRefs.current[cat.slug] = el;
                }}
                className="scroll-mt-36"
              >
                <div className="flex items-baseline justify-between border-b border-ink/20 pb-3 mb-8">
                  <div className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-accent tracking-[0.18em]">
                      No. {String(catIdx + 1).padStart(2, '0')}
                    </span>
                    <h2 className="font-display text-h2 text-ink">{cat.name}</h2>
                  </div>
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    {t('menu:itemCount', { count: cat.items.length })}
                  </span>
                </div>

                <AnimatePresence mode="wait">
                {viewMode === 'grid' ? (
                  <motion.div
                    key={`grid-${cat.id}`}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: reduced ? 0.15 : 0.36, ease: MOTION.ease.expo }}
                    layout
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12"
                  >
                    {cat.items.map((item, idx) => (
                      <motion.article
                        key={item.id}
                        layout
                        data-cursor={item.isAvailable ? 'XEM' : undefined}
                        transition={{ duration: reduced ? 0.15 : 0.4, ease: MOTION.ease.expo }}
                        onClick={() => setSelectedItem(item)}
                        className={`group cursor-pointer flex flex-col ${
                          !item.isAvailable ? 'opacity-60' : ''
                        }`}
                      >
                        <div className="relative overflow-hidden border border-line bg-paper aspect-[4/5]">
                          <motion.div
                            layoutId={`menu-img-${item.id}`}
                            className="w-full h-full"
                          >
                            <img
                              src={item.imageUrl ?? '/uploads/seed/menu-latte.webp'}
                              alt={item.name}
                              loading="lazy"
                              className={`w-full h-full object-cover transition-transform duration-700 ease-expo ${
                                item.isAvailable ? 'group-hover:scale-[1.045]' : 'grayscale'
                              }`}
                            />
                          </motion.div>

                          {!item.isAvailable ? (
                            <div className="absolute top-3 left-3">
                              <Badge tone="danger">{t('menu:soldOut')}</Badge>
                            </div>
                          ) : (
                            <div className="absolute bottom-3 right-3">
                              <Magnetic strength={0.3}>
                                <button
                                  type="button"
                                  data-cursor="THÊM"
                                  aria-label={`${t('menu:addQuick')} ${item.name}`}
                                  onClick={(e) => handleQuickAdd(e, item)}
                                  className="w-11 h-11 bg-paper/94 border border-line text-ink hover:bg-accent hover:text-paper hover:border-accent flex items-center justify-center transition-colors"
                                >
                                  <Plus size={16} strokeWidth={1.25} />
                                </button>
                              </Magnetic>
                            </div>
                          )}

                          {item.isFeatured && item.isAvailable && (
                            <span className="absolute top-3 left-3 px-2 py-0.5 bg-paper/95 border border-line font-mono text-[10px] uppercase tracking-[0.18em] text-ink">
                              Fig. {String(idx + 1).padStart(2, '0')}
                            </span>
                          )}
                        </div>

                        <div className="mt-3.5 flex-1 flex flex-col">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-lg text-ink leading-snug group-hover:text-accent transition-colors">
                              {item.name}
                            </h3>
                            <span className="font-mono text-xs text-ink shrink-0 tabular-nums">
                              {formatVnd(item.basePrice, locale)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-ink-muted line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                          <div className="mt-3 pt-2 border-t border-line flex items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {item.tags.slice(0, 2).map((tag) => (
                                <span
                                  key={tag}
                                  className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted"
                                >
                                  #{t(`menu:tags.${tag}`, { defaultValue: tag })}
                                </span>
                              ))}
                            </div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
                              {item.ratingCount && item.ratingCount > 0
                                ? `★ ${item.ratingAvg?.toFixed(1)} · `
                                : ''}
                              {item.isAvailable ? t('menu:customize') : t('menu:soldOut')}
                            </span>
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </motion.div>
                ) : (
                  /* Paper-Menu List Mode: Name ············ Price + velocity-tilting floating thumbnail on desktop */
                  <motion.ul
                    key={`list-${cat.id}`}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                    transition={{ duration: reduced ? 0.15 : 0.34, ease: MOTION.ease.expo }}
                    layout
                    className="divide-y divide-line border-b border-line"
                  >
                    {cat.items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        data-cursor={item.isAvailable ? 'XEM' : undefined}
                        transition={{ duration: reduced ? 0.15 : 0.36, ease: MOTION.ease.expo }}
                        onClick={() => setSelectedItem(item)}
                        onMouseEnter={(e) => {
                          if (item.imageUrl) {
                            previewTargetRef.current = { x: e.clientX, y: e.clientY, active: true };
                            setHoveredPreview({ imageUrl: item.imageUrl, name: item.name });
                          }
                        }}
                        onMouseMove={(e) => {
                          if (item.imageUrl) {
                            previewTargetRef.current = { x: e.clientX, y: e.clientY, active: true };
                          }
                        }}
                        onMouseLeave={() => {
                          previewTargetRef.current.active = false;
                          setHoveredPreview(null);
                        }}
                        className={`group py-5 cursor-pointer transition-colors hover:bg-surface/70 px-2 -mx-2 ${
                          !item.isAvailable ? 'opacity-55' : ''
                        }`}
                      >
                        <div className="flex items-baseline gap-3">
                          <h3 className="font-display text-xl md:text-2xl text-ink group-hover:text-accent transition-colors shrink-0 max-w-[70%]">
                            {item.name}
                          </h3>
                          {!item.isAvailable && (
                            <Badge tone="danger" className="shrink-0">
                              {t('menu:soldOut')}
                            </Badge>
                          )}
                          <span
                            aria-hidden="true"
                            className="flex-1 border-b border-dotted border-ink-muted/45 mx-2 translate-y-[-4px]"
                          />
                          <span className="font-mono text-sm md:text-base text-ink tabular-nums shrink-0">
                            {formatVnd(item.basePrice, locale)}
                          </span>
                          <button
                            type="button"
                            disabled={!item.isAvailable}
                            aria-label={`${t('menu:addQuick')} ${item.name}`}
                            onClick={(e) => handleQuickAdd(e, item)}
                            className="ml-2 w-10 h-10 border border-line hover:border-accent hover:bg-accent hover:text-paper flex items-center justify-center shrink-0 transition-colors disabled:opacity-30"
                          >
                            <Plus size={15} strokeWidth={1.25} />
                          </button>
                        </div>
                        <p className="mt-1.5 text-sm text-ink-muted max-w-2xl leading-relaxed">
                          {item.description}
                        </p>
                      </motion.li>
                    ))}
                  </motion.ul>
                )}
                </AnimatePresence>
              </section>
            ))}
          </div>
        </LayoutGroup>
      )}

      {/* Desktop spring-inertia + velocity-tilting floating photo preview in Paper-List view */}
      <AnimatePresence>
        {viewMode === 'list' && hoveredPreview && !reduced && (
          <motion.div
            ref={previewCardRef}
            key="paper-menu-float"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.24, ease: MOTION.ease.expo }}
            className="hidden lg:block pointer-events-none fixed top-0 left-0 z-50 w-48 aspect-[4/5] bg-surface border border-line shadow-overlay p-1.5 will-change-transform"
          >
            <img
              src={hoveredPreview.imageUrl}
              alt={hoveredPreview.name}
              className="w-full h-full object-cover"
            />
          </motion.div>
        )}
      </AnimatePresence>

      <MenuItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
