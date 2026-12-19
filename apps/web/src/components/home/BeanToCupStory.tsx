import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGSAP } from '@gsap/react';
import { useReducedMotionPref } from '@/lib/motion';
import { EditorialIndex } from '@/components/ui/EditorialPrimitives';

const CHAPTER_IMAGES = [
  '/uploads/seed/editorial-story-01-origin.webp',
  '/uploads/seed/editorial-story-02-roast.webp',
  '/uploads/seed/editorial-story-03-brew.webp',
  '/uploads/seed/editorial-story-04-cup.webp',
];

const CHAPTER_META = [
  '1,500M · CAU DAT HIGHLANDS',
  '5KG · SMALL-BATCH ROAST',
  '92°C · PHIN / V60 / CHASEN',
  'KOMOREBI · QUIET RITUAL',
];

/**
 * Scroll-pinned 4-chapter editorial storytelling section ("Từ hạt đến ly").
 * Pins smoothly on desktop with GSAP ScrollTrigger (01 — 04 progress indicator);
 * degrades gracefully to a readable vertical magazine sequence on mobile or reduced-motion.
 */
export function BeanToCupStory() {
  const { t } = useTranslation('common');
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const reduced = useReducedMotionPref();

  const chapters = [
    {
      num: '01',
      title: t('home.chapter1Title'),
      body: t('home.chapter1Body'),
      img: CHAPTER_IMAGES[0]!,
      meta: CHAPTER_META[0]!,
    },
    {
      num: '02',
      title: t('home.chapter2Title'),
      body: t('home.chapter2Body'),
      img: CHAPTER_IMAGES[1]!,
      meta: CHAPTER_META[1]!,
    },
    {
      num: '03',
      title: t('home.chapter3Title'),
      body: t('home.chapter3Body'),
      img: CHAPTER_IMAGES[2]!,
      meta: CHAPTER_META[2]!,
    },
    {
      num: '04',
      title: t('home.chapter4Title'),
      body: t('home.chapter4Body'),
      img: CHAPTER_IMAGES[3]!,
      meta: CHAPTER_META[3]!,
    },
  ];

  useGSAP(
    () => {
      if (reduced || typeof window === 'undefined') return;
      if (window.innerWidth < 1024) return;

      let cancelled = false;
      let stInstance: { kill: () => void } | null = null;

      void (async () => {
        try {
          const [{ default: gsap }, { ScrollTrigger }] = await Promise.all([
            import('gsap'),
            import('gsap/ScrollTrigger'),
          ]);
          if (cancelled || !sectionRef.current) return;
          gsap.registerPlugin(ScrollTrigger);

          stInstance = ScrollTrigger.create({
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom bottom',
            invalidateOnRefresh: true,
            scrub: 0.2,
            onUpdate: (self) => {
              const idx = Math.min(3, Math.floor(self.progress * 4));
              setActiveIndex(idx);
            },
          });
        } catch {
          // Graceful fallback in non-browser environments
        }
      })();

      return () => {
        cancelled = true;
        stInstance?.kill();
      };
    },
    { scope: sectionRef, dependencies: [reduced] },
  );

  const active = chapters[activeIndex] ?? chapters[0]!;

  const jumpToChapter = (idx: number) => {
    setActiveIndex(idx);
    if (typeof window !== 'undefined' && window.innerWidth >= 1024 && sectionRef.current && !reduced) {
      const rect = sectionRef.current.getBoundingClientRect();
      const sectionTop = rect.top + window.scrollY;
      const scrollable = Math.max(0, sectionRef.current.offsetHeight - window.innerHeight);
      const targetY = sectionTop + (scrollable * (idx + 0.15)) / chapters.length;
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={sectionRef}
      className={`relative bg-paper border-y border-line py-20 lg:py-0 ${
        reduced ? '' : 'lg:h-[260vh]'
      }`}
    >
      {/* Desktop sticky storytelling layout — avoids DOM pin-spacer overlaps */}
      <div
        className={`hidden lg:flex max-w-[1440px] mx-auto px-10 flex-col justify-center ${
          reduced ? 'min-h-[680px] py-16' : 'sticky top-16 h-[calc(100vh-4rem)]'
        }`}
      >
        <EditorialIndex label={t('home.storyIndex')} className="mb-8" />

        <div className="grid grid-cols-12 gap-12 items-center">
          {/* Left 5 cols: Chapter progress rail + active chapter text */}
          <div className="col-span-5 space-y-8">
            <div className="flex items-center gap-4 font-mono text-xs uppercase tracking-[0.2em]">
              <span className="text-accent">{active.num}</span>
              <span className="h-px w-16 bg-line relative overflow-hidden">
                <span
                  className="absolute inset-y-0 left-0 bg-accent transition-all duration-500 ease-expo"
                  style={{ width: `${((activeIndex + 1) / chapters.length) * 100}%` }}
                />
              </span>
              <span className="text-ink-muted">04</span>
            </div>

            <div className="min-h-[200px] flex flex-col justify-center">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent mb-3">
                {active.meta}
              </p>
              <h2 className="font-display text-h1 text-ink leading-[1.08]">{active.title}</h2>
              <p className="mt-5 text-body text-ink-muted max-w-md">{active.body}</p>
            </div>

            {/* Interactive chapter jump buttons so keyboard/click users never feel locked */}
            <div className="grid grid-cols-4 gap-2 pt-4 border-t border-line">
              {chapters.map((ch, idx) => (
                <button
                  key={ch.num}
                  type="button"
                  onClick={() => jumpToChapter(idx)}
                  className={`text-left py-2 border-t-2 transition-colors ${
                    idx === activeIndex
                      ? 'border-accent text-ink'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  <span className="block font-mono text-[11px] tracking-[0.16em]">{ch.num}</span>
                  <span className="block text-xs truncate mt-0.5">{ch.title}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right 7 cols: Cross-fading layered editorial plates */}
          <div className="col-span-7 flex justify-end">
            <div className="relative w-full max-w-[480px] aspect-[3/4] max-h-[70vh] border border-line bg-line/30 overflow-hidden">
              {chapters.map((ch, idx) => (
                <img
                  key={ch.num}
                  src={ch.img}
                  alt={ch.title}
                  loading="lazy"
                  className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-expo ${
                    idx === activeIndex
                      ? 'opacity-100 scale-100'
                      : 'opacity-0 scale-105 pointer-events-none'
                  }`}
                />
              ))}
              <div className="absolute bottom-4 left-4 right-4 bg-paper/92 backdrop-blur-sm border border-line px-4 py-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]">
                <span>Fig. {active.num}</span>
                <span className="text-ink-muted">{active.meta}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile & tablet readable stacked editorial sequence */}
      <div className="lg:hidden max-w-[1440px] mx-auto px-5 md:px-10 space-y-12">
        <EditorialIndex label={t('home.storyIndex')} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {chapters.map((ch) => (
            <article key={ch.num} className="space-y-4">
              <div className="aspect-[3/4] overflow-hidden border border-line bg-line/30">
                <img src={ch.img} alt={ch.title} loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted border-b border-line pb-2">
                <span className="text-accent">{ch.num} / 04</span>
                <span>{ch.meta}</span>
              </div>
              <h3 className="font-display text-2xl text-ink">{ch.title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{ch.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
