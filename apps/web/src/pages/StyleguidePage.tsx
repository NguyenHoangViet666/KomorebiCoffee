import {
  Badge,
  Button,
  EditorialIndex,
  FigureCaption,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { EmptyState, ErrorState } from '@/components/ui/EditorialIllustrations';

const COLOR_TOKENS = [
  { name: 'paper', hex: '#FAFAF7', cls: 'bg-paper' },
  { name: 'surface', hex: '#FFFFFF', cls: 'bg-surface' },
  { name: 'ink', hex: '#1C1C1A', cls: 'bg-ink' },
  { name: 'ink-muted', hex: '#6B6A66', cls: 'bg-ink-muted' },
  { name: 'line', hex: '#E6E4DF', cls: 'bg-line' },
  { name: 'accent', hex: '#3F5B4A', cls: 'bg-accent' },
  { name: 'accent-soft', hex: '#E8EEE9', cls: 'bg-accent-soft' },
  { name: 'danger', hex: '#A23B2C', cls: 'bg-danger' },
];

export function StyleguidePage() {
  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 space-y-20">
      <header className="space-y-4 border-b border-line pb-10">
        <EditorialIndex label="Styleguide · Design Tokens & Editorial Components" />
        <h1 className="font-display text-display text-ink">Komorebi Design System</h1>
        <p className="text-body text-ink-muted max-w-2xl">
          Washi paper surfaces, matcha green sole accent, architectural 1px rules, 0–2px corners,
          Shippori Mincho / Noto Serif editorial headings, Noto Sans body, IBM Plex Mono metadata.
        </p>
      </header>

      <section className="space-y-6">
        <EditorialIndex label="01 / Color Palette" />
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
          {COLOR_TOKENS.map((c) => (
            <div key={c.name} className="border border-line bg-surface p-2.5 space-y-2">
              <div className={`h-20 border border-line ${c.cls}`} />
              <p className="font-mono text-xs text-ink">{c.name}</p>
              <p className="font-mono text-[11px] text-ink-muted">{c.hex}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <EditorialIndex label="02 / Typography Scale" />
        <div className="divide-y divide-line border-y border-line">
          <div className="py-6">
            <span className="font-mono text-caption uppercase text-ink-muted">display-xl</span>
            <p className="font-display text-display-xl leading-none">Komorebi</p>
          </div>
          <div className="py-6">
            <span className="font-mono text-caption uppercase text-ink-muted">display</span>
            <p className="font-display text-display">Ánh nắng xuyên qua tán lá</p>
          </div>
          <div className="py-6 grid md:grid-cols-3 gap-6">
            <div>
              <span className="font-mono text-caption uppercase text-ink-muted">h1</span>
              <p className="font-display text-h1">Hojicha Latte</p>
            </div>
            <div>
              <span className="font-mono text-caption uppercase text-ink-muted">h2</span>
              <p className="font-display text-h2">Cà phê muối Huế</p>
            </div>
            <div>
              <span className="font-mono text-caption uppercase text-ink-muted">h3</span>
              <p className="font-display text-h3">宇治抹茶 · 45.000 ₫</p>
            </div>
          </div>
          <div className="py-6 grid md:grid-cols-2 gap-6">
            <div>
              <span className="font-mono text-caption uppercase text-ink-muted">body (17px / 1.7)</span>
              <p className="mt-2 text-body text-ink-muted">
                Một tách ngon không cần vội; chỉ cần đúng nhiệt độ nước và một buổi sáng đủ chậm.
              </p>
            </div>
            <div>
              <span className="font-mono text-caption uppercase text-ink-muted">caption (12px mono)</span>
              <p className="mt-2 font-mono text-caption uppercase tracking-[0.2em] text-ink">
                No. 01 / 04 · Fig. 03 — Hojicha Latte · 59.000 ₫
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <EditorialIndex label="03 / Interactive Primitives" />
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary Action</Button>
          <Button variant="ghost">Ghost Action</Button>
          <Button variant="danger">Danger Action</Button>
          <Button variant="primary" loading>
            Submitting
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Badge tone="neutral">Neutral Badge</Badge>
          <Badge tone="accent">Open Now · Accent</Badge>
          <Badge tone="danger">Sold Out · Danger</Badge>
        </div>
      </section>

      <section className="space-y-6">
        <EditorialIndex label="04 / Media, Skeletons & States" />
        <div className="grid md:grid-cols-3 gap-6">
          <figure>
            <img
              src="/uploads/seed/menu-matcha-iced.webp"
              alt="Uji Matcha Latte"
              className="aspect-[4/5] w-full object-cover border border-line"
            />
            <FigureCaption index="Fig. 01" title="Uji Matcha Latte" meta="62.000 ₫" />
          </figure>
          <div className="space-y-3">
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="space-y-4">
            <EmptyState title="Giỏ hàng trống" description="Chưa có món nào được chọn." />
            <ErrorState title="Mất kết nối tạm thời" description="Vui lòng thử tải lại." />
          </div>
        </div>
      </section>
    </div>
  );
}
