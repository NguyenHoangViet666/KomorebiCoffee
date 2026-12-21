import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowUpRight, Clock, MapPin, Phone, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, normalizeLocale } from '@komorebi/shared';
import { fetchMenu, fetchPublicSettings, type MenuItemDto } from '@/lib/api';
import { useReducedMotionPref } from '@/lib/motion';
import { KomorebiHero } from '@/components/home/KomorebiHero';
import { BeanToCupStory } from '@/components/home/BeanToCupStory';
import {
  ClipImage,
  LineReveal,
  VelocityMarquee,
} from '@/components/motion/RevealPrimitives';
import { Magnetic } from '@/components/motion/Magnetic';
import {
  Badge,
  EditorialIndex,
  FigureCaption,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { MenuItemDetailModal } from '@/components/menu/MenuItemDetailModal';

const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

function ParallaxPlate({
  children,
  offset = 24,
  className = '',
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [offset, -offset]);

  return (
    <motion.div ref={ref} style={{ y }} className={`will-change-transform ${className}`}>
      {children}
    </motion.div>
  );
}

export function HomePage({ introDone }: { introDone: boolean }) {
  const { t, i18n } = useTranslation(['common', 'menu']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const [selectedItem, setSelectedItem] = useState<MenuItemDto | null>(null);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  const { data: menuData, isLoading: menuLoading } = useQuery({
    queryKey: ['menu', locale],
    queryFn: () => fetchMenu(locale),
    staleTime: 60_000,
  });

  const featuredItems = useMemo(() => {
    if (!menuData) return [];
    const all = menuData.categories.flatMap((c) => c.items);
    return all.filter((item) => item.isFeatured).slice(0, 6);
  }, [menuData]);

  const marqueeItems = useMemo(() => {
    if (featuredItems.length > 0) {
      return featuredItems.map((i) => i.name);
    }
    return [
      'Cà phê sữa đá phin',
      'Usucha Matcha Uji',
      'Hojicha Latte',
      'Cà phê muối Huế',
      'Matcha Tiramisu',
      'Bạc xỉu Sài Gòn',
    ];
  }, [featuredItems]);

  return (
    <div>
      {/* HERO */}
      <KomorebiHero settings={settings} introDone={introDone} />

      {/* NO. 01 / 04 — ASYMMETRIC FEATURED SIGNATURE SPREAD */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 py-24 md:py-36">
        <EditorialIndex label={t('common:home.featuredIndex')} />

        <div className="mt-10 grid grid-cols-4 md:grid-cols-12 gap-6 items-end">
          <div className="col-span-4 md:col-span-8">
            <LineReveal>
              <h2 className="font-display text-display text-ink leading-[0.98]">
                {t('common:home.featuredTitle')}
              </h2>
            </LineReveal>
          </div>
          <div className="col-span-4 md:col-span-4 flex md:justify-end">
            <Link
              to="/menu"
              className="editorial-link inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-accent py-2"
            >
              <span>{t('common:home.viewAllMenu')}</span>
              <ArrowUpRight size={15} strokeWidth={1.25} />
            </Link>
          </div>
        </div>

        {menuLoading ? (
          <div className="mt-14 grid grid-cols-1 md:grid-cols-12 gap-8">
            <Skeleton className="md:col-span-6 aspect-[4/5]" />
            <Skeleton className="md:col-span-6 aspect-[4/5]" />
          </div>
        ) : (
          <div className="mt-14 grid grid-cols-4 md:grid-cols-12 gap-x-6 md:gap-x-8 gap-y-14">
            {featuredItems.map((item, idx) => {
              // Intentional asymmetric editorial magazine column rhythms — never uniform 3-up cards
              const colPatterns = [
                'col-span-4 md:col-span-6',
                'col-span-4 md:col-span-5 md:col-start-8 md:mt-20',
                'col-span-4 md:col-span-4 md:mt-6',
                'col-span-4 md:col-span-6 md:col-start-6 md:-mt-8',
                'col-span-4 md:col-span-5 md:col-start-2',
                'col-span-4 md:col-span-5 md:col-start-8 md:mt-14',
              ];
              const colClass = colPatterns[idx % colPatterns.length];

              return (
                <ParallaxPlate
                  key={item.id}
                  offset={idx % 2 === 0 ? 22 : -22}
                  className={colClass}
                >
                  <article
                    data-cursor="XEM"
                    onClick={() => setSelectedItem(item)}
                    className="group cursor-pointer"
                  >
                    <figure>
                      <div className="relative">
                        <ClipImage
                          src={item.imageUrl ?? '/uploads/seed/menu-latte.webp'}
                          alt={item.name}
                          aspectClass="aspect-[4/5]"
                          hoverCaption={`${t('menu:customize')} · ${formatVnd(item.basePrice, locale)}`}
                          layoutId={`menu-img-${item.id}`}
                          className="border border-line"
                        />
                        <div className="absolute top-3 right-3">
                          <Magnetic strength={0.3}>
                            <button
                              type="button"
                              data-cursor="THÊM"
                              aria-label={`${t('menu:addToCart')} ${item.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedItem(item);
                              }}
                              className="w-11 h-11 bg-paper/92 border border-line text-ink hover:bg-accent hover:text-paper hover:border-accent flex items-center justify-center transition-colors"
                            >
                              <Plus size={16} strokeWidth={1.25} />
                            </button>
                          </Magnetic>
                        </div>
                      </div>

                      <FigureCaption
                        index={`Fig. ${String(idx + 1).padStart(2, '0')}`}
                        title={item.name}
                        meta={formatVnd(item.basePrice, locale)}
                      />
                      <p className="mt-2.5 text-sm text-ink-muted leading-relaxed line-clamp-2 max-w-md">
                        {item.description}
                      </p>
                    </figure>
                  </article>
                </ParallaxPlate>
              );
            })}
          </div>
        )}
      </section>

      {/* VELOCITY-REACTIVE MARQUEE */}
      <VelocityMarquee items={marqueeItems} />

      {/* NO. 02 / 04 — SCROLL-PINNED STORYTELLING ("Từ hạt đến ly") */}
      <BeanToCupStory />

      {/* NO. 03 / 04 — EDITORIAL BRAND ESSAY & PULL QUOTE */}
      <section className="max-w-[1440px] mx-auto px-5 md:px-10 py-24 md:py-40">
        <EditorialIndex label={t('common:home.essayIndex')} />

        <div className="mt-12 grid grid-cols-4 md:grid-cols-12 gap-8 md:gap-12 items-start">
          <div className="col-span-4 md:col-span-7 space-y-8">
            <LineReveal>
              <h2 className="font-display text-h1 text-ink leading-[1.1]">
                {t('common:home.essayTitle')}
              </h2>
            </LineReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-body text-ink-muted">
              <p>{t('common:home.essayP1')}</p>
              <p>{t('common:home.essayP2')}</p>
            </div>

            <blockquote className="border-l-2 border-accent pl-6 py-2 my-8">
              <p className="font-display text-2xl md:text-3xl text-ink leading-[1.35]">
                {t('common:home.pullQuote')}
              </p>
            </blockquote>

            <div className="pt-2">
              <Magnetic>
                <Link to="/reservations" className={buttonClasses('secondary', 'md')}>
                  {t('common:home.ctaReserve')}
                </Link>
              </Magnetic>
            </div>
          </div>

          <div className="col-span-4 md:col-span-5 space-y-6">
            <ParallaxPlate offset={18}>
              <figure data-cursor="XEM">
                <ClipImage
                  src="/uploads/seed/editorial-space.webp"
                  alt="Komorebi Coffee minimalist wood interior"
                  aspectClass="aspect-[16/10]"
                  className="border border-line"
                />
                <FigureCaption index="Fig. 07" title="Saigon Space · Raw Oak & Washi" />
              </figure>
            </ParallaxPlate>

            <ParallaxPlate offset={-20} className="md:w-4/5 md:ml-auto">
              <figure data-cursor="XEM">
                <ClipImage
                  src="/uploads/seed/editorial-craft.webp"
                  alt="Barista hand-pouring coffee"
                  aspectClass="aspect-[3/4]"
                  className="border border-line"
                />
                <FigureCaption index="Fig. 08" title="Slow Bar Craft" />
              </figure>
            </ParallaxPlate>
          </div>
        </div>
      </section>

      {/* NO. 04 / 04 — HOURS, ADDRESS & OPENSTREETMAP */}
      <section className="border-t border-line bg-surface/60 py-24 md:py-36">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10">
          <EditorialIndex label={t('common:home.visitIndex')} />

          <div className="mt-10 grid grid-cols-4 md:grid-cols-12 gap-10 items-start">
            <div className="col-span-4 md:col-span-5 space-y-8">
              <div>
                <LineReveal>
                  <h2 className="font-display text-h1 text-ink">
                    {t('common:home.visitTitle')}
                  </h2>
                </LineReveal>
                {settings && (
                  <div className="mt-4">
                    <Badge tone={settings.isOpen ? 'accent' : 'danger'}>
                      {settings.isOpen ? t('common:status.open') : t('common:status.closed')}
                    </Badge>
                  </div>
                )}
              </div>

              <div className="space-y-4 border-t border-line pt-6 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin size={16} strokeWidth={1.25} className="text-accent mt-1 shrink-0" />
                  <div>
                    <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                      {t('common:home.addressHeading')}
                    </p>
                    <p className="mt-1 text-ink">
                      {settings?.address ?? '42 Lý Tự Trọng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone size={16} strokeWidth={1.25} className="text-accent mt-1 shrink-0" />
                  <div>
                    <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                      {t('common:home.phoneHeading')}
                    </p>
                    <p className="mt-1 font-mono text-ink">
                      {settings?.phone ?? '028 3824 0918'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock size={16} strokeWidth={1.25} className="text-accent mt-1 shrink-0" />
                  <div className="w-full">
                    <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted mb-2">
                      {t('common:home.hoursHeading')}
                    </p>
                    <dl className="divide-y divide-line border-t border-b border-line">
                      {DAY_ORDER.map((day) => {
                        const h = settings?.openingHours[day];
                        return (
                          <div
                            key={day}
                            className="py-1.5 flex items-center justify-between text-xs"
                          >
                            <dt className="text-ink-muted">{t(`common:days.${day}`)}</dt>
                            <dd className="font-mono tabular-nums text-ink">
                              {h?.closed
                                ? t('common:status.closed')
                                : `${h?.open ?? '07:00'} — ${h?.close ?? '22:00'}`}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  </div>
                </div>

                {settings && (
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted pt-1">
                    {t('common:home.deliveryNote', {
                      fee: formatVnd(settings.deliveryFee, locale),
                      threshold: formatVnd(settings.freeDeliveryThreshold, locale),
                    })}
                  </p>
                )}
              </div>
            </div>

            {/* Embedded OpenStreetMap iframe strictly clipped inside editorial map frame (no API key needed) */}
            <div className="col-span-4 md:col-span-7 min-w-0">
              <div className="relative isolate border border-line bg-paper overflow-hidden aspect-[16/11]">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-paper"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
                    10.7772° N · 106.7009° E
                  </p>
                  <p className="mt-2 font-display text-2xl text-ink">Komorebi Coffee Saigon</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {settings?.address ?? '42 Lý Tự Trọng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh'}
                  </p>
                </div>
                <iframe
                  title="Komorebi Coffee Saigon Map"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=106.6960%2C10.7735%2C106.7060%2C10.7810&layer=mapnik&marker=10.7772%2C106.7009"
                  loading="lazy"
                  className="relative z-10 block w-full h-full border-0"
                />
              </div>
              <FigureCaption
                index="Map"
                title="42 Lý Tự Trọng, District 1, Ho Chi Minh City"
                meta="OpenStreetMap"
              />
            </div>
          </div>
        </div>
      </section>

      <MenuItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
