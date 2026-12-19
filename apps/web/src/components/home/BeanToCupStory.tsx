import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useGSAP } from '@gsap/react';
import { MOTION, useReducedMotionPref } from '@/lib/motion';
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
 * Scroll-scrubbed 4-chapter editorial storytelling ("Từ hạt đến ly"):
 * - Desktop: Sticky frame inside a 300vh container driven 1:1 by GSAP ScrollTrigger.
 * - Each subsequent plate wipes upward via continuous clip-path inset() + micro-zoom scale,
 *   while the 01—04 progress bar fills fluidly with zero React render jank.
 * - Mobile / reduced-motion: Clean vertical magazine sequence.
 */
export function BeanToCupStory() {
  const { t } = useTranslation('common');
  const sectionRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLSpanElement>(null);
  const plateRefs = useRef<Array<HTMLDivElement | null>>([]);
  const imgRefs = useRef<Array<HTMLImageElement | null>>([]);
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

  const applyProgress = (p: number) => {
    const clamped = Math.max(0, Math.min(1, p));
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.06, clamped)})`;
    }

    // 3 transitions across 4 chapters: [0..1/3], [1/3..2/3], [2/3..1]
    const seg = 1 / 3;
    for (let i = 0; i < 4; i++) {
      const plate = plateRefs.current[i];
      const img = imgRefs.current[i];
      if (!plate || !img) continue;
      if (i === 0) {
        plate.style.clipPath = 'inset(0% 0% 0% 0%)';
        const drift = 1 + Math.min(1, clamped / seg) * 0.05;
        img.style.transform = `scale(${drift.toFixed(4)})`;
      } else {
        const start = (i - 1) * seg;
        const local = Math.max(0, Math.min(1, (clamped - start) / seg));
        const topClip = (1 - local) * 100;
        plate.style.clipPath = `inset(${topClip.toFixed(2)}% 0% 0% 0%)`;
        const scale = 1.1 - local * 0.1;
        img.style.transform = `scale(${scale.toFixed(4)})`;
      }
    }
  };

  useGSAP(
    () => {
      if (reduced || typeof window === 'undefined') return;
      if (window.innerWidth < 1024) return;

      applyProgress(0);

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
            scrub: true,
            onUpdate: (self) => {
              applyProgress(self.progress);
              const nextIdx = Math.min(3, Math.floor(self.progress * 3.999));
              setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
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
      const targetProgress = idx === 0 ? 0.02 : idx === 3 ? 0.99 : idx / 3;
      applyProgress(targetProgress);
      window.scrollTo({ top: sectionTop + scrollable * targetProgress, behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={sectionRef}
      className={`relative bg-paper border-y border-line py-20 lg:py-0 ${
        reduced ? '' : 'lg:h-[300vh]'
      }`}
    >
      {/* Desktop sticky 1:1 scrubbed storytelling frame */}
      <div
        className={`hidden lg:flex max-w-[1440px] mx-auto px-10 flex-col justify-center ${
          reduced ? 'min-h-[680px] py-16' : 'sticky top-16 h-[calc(100vh-4rem)]'
        }`}
      >
        <EditorialIndex label={t('home.storyIndex')} className="mb-8" />

        <div className="grid grid-cols-12 gap-12 items-center">
          {/* Left 5 cols: Continuous progress rail + masked chapter text transition */}
          <div className="col-span-5 space-y-8">
            <div className="flex items-center gap-4 font-mono text-xs uppercase tracking-[0.2em]">
              <span className="text-accent tabular-nums">{active.num}</span>
              <span className="h-[2px] w-24 bg-line relative overflow-hidden">
                <span
                  ref={progressBarRef}
                  className="absolute inset-0 bg-accent origin-left will-change-transform"
                  style={{
                    transform: reduced
                      ? `scaleX(${(activeIndex + 1) / chapters.length})`
                      : 'scaleX(0.06)',
                  }}
                />
              </span>
              <span className="text-ink-muted">04</span>
            </div>

            <div className="min-h-[210px] flex flex-col justify-center overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.num}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: reduced ? 0.14 : 0.34, ease: MOTION.ease.expo },
                  }}
                  exit={
                    reduced
                      ? { opacity: 0, transition: { duration: 0.1 } }
                      : { opacity: 0, y: -12, transition: { duration: 0.14, ease: 'easeIn' } }
                  }
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent mb-3">
                    {active.meta}
                  </p>
                  <h2 className="font-display text-h1 text-ink leading-[1.08]">{active.title}</h2>
                  <p className="mt-5 text-body text-ink-muted max-w-md">{active.body}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Interactive chapter jump buttons */}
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

          {/* Right 7 cols: Stacked editorial plates wiped via continuous 1:1 clip-path curtain */}
          <div className="col-span-7 flex justify-end">
            <div
              data-cursor="CUỘN"
              className="relative w-full max-w-[490px] aspect-[3/4] max-h-[70vh] border border-line bg-line/30 overflow-hidden"
            >
              {chapters.map((ch, idx) => (
                <div
                  key={ch.num}
                  ref={(el) => {
                    plateRefs.current[idx] = el;
                  }}
                  style={{
                    zIndex: idx + 1,
                    clipPath:
                      reduced
                        ? idx === activeIndex
                          ? 'inset(0% 0% 0% 0%)'
                          : 'inset(100% 0% 0% 0%)'
                        : idx === 0
                          ? 'inset(0% 0% 0% 0%)'
                          : 'inset(100% 0% 0% 0%)',
                  }}
                  className="absolute inset-0 overflow-hidden will-change-[clip-path]"
                >
                  <img
                    ref={(el) => {
                      imgRefs.current[idx] = el;
                    }}
                    src={ch.img}
                    alt={ch.title}
                    loading="eager"
                    className="w-full h-full object-cover will-change-transform"
                  />
                </div>
              ))}
              <div className="absolute bottom-4 left-4 right-4 z-20 bg-paper/92 backdrop-blur-sm border border-line px-4 py-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em]">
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
