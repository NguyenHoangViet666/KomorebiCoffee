import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatVnd, normalizeLocale } from '@komorebi/shared';
import { apiFetch } from '@/lib/api';
import { CountUpNumber } from '@/components/motion/RevealPrimitives';
import { EditorialIndex, Skeleton } from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';

interface StatsResponse {
  range: { from: string; to: string };
  summary: {
    totalRevenue: number;
    completedOrders: number;
    averageOrderValue: number;
  };
  daily: Array<{ date: string; revenue: number; orders: number }>;
  topItems: Array<{ name: string; quantity: number; revenue: number }>;
  orderTypes: Array<{ type: string; count: number; revenue: number; sharePct: number }>;
  heatmap: Array<{ weekday: number; hour: number; count: number }>;
  maxHeat: number;
}

function vnDateOffset(daysAgo: number): string {
  const vn = new Date(Date.now() + 7 * 60 * 60 * 1000 - daysAgo * 86400_000);
  return `${vn.getUTCFullYear()}-${String(vn.getUTCMonth() + 1).padStart(2, '0')}-${String(vn.getUTCDate()).padStart(2, '0')}`;
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 15 }, (_, i) => 7 + i);

export function AdminStatsPage() {
  const { t, i18n } = useTranslation(['admin', 'checkout']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);

  const [preset, setPreset] = useState<'7' | '30' | '90' | 'custom'>('30');
  const [from, setFrom] = useState(() => vnDateOffset(29));
  const [to, setTo] = useState(() => vnDateOffset(0));

  const applyPreset = (days: '7' | '30' | '90') => {
    setPreset(days);
    setFrom(vnDateOffset(Number(days) - 1));
    setTo(vnDateOffset(0));
  };

  const validRange = /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-stats', from, to],
    enabled: validRange,
    queryFn: () =>
      apiFetch<StatsResponse>(
        `/api/admin/stats?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      ),
  });

  const heatLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const cell of data?.heatmap ?? []) {
      map.set(`${cell.weekday}-${cell.hour}`, cell.count);
    }
    return map;
  }, [data]);

  const maxTopQty = Math.max(1, ...(data?.topItems.map((i) => i.quantity) ?? [1]));

  const csvUrl = `/api/admin/stats/export.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;

  return (
    <div className="space-y-8">
      {/* Header + Range Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <EditorialIndex label={t('admin:stats.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:stats.title')}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['7', '30', '90'] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => applyPreset(days)}
              className={`px-3 py-2 min-h-[40px] border font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
                preset === days
                  ? 'border-accent bg-accent text-paper'
                  : 'border-line bg-surface text-ink hover:border-ink'
              }`}
            >
              {t(`admin:stats.range${days}`)}
            </button>
          ))}
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setPreset('custom');
              setFrom(e.target.value);
            }}
            aria-label="From date"
            className="px-2.5 py-2 bg-surface border border-line font-mono text-xs"
          />
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setPreset('custom');
              setTo(e.target.value);
            }}
            aria-label="To date"
            className="px-2.5 py-2 bg-surface border border-line font-mono text-xs"
          />
          <a
            href={csvUrl}
            download
            className={buttonClasses('secondary', 'sm')}
          >
            <Download size={14} strokeWidth={1.25} />
            <span>{t('admin:stats.exportCsv')}</span>
          </a>
        </div>
      </div>

      {isLoading || !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-80" />
        </div>
      ) : (
        <>
          {/* Monumental Mincho KPI Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="min-w-0 overflow-hidden border border-line bg-surface p-6">
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                {t('admin:stats.revenueTotal')}
              </p>
              <p className="mt-4 font-display text-2xl lg:text-3xl xl:text-[2.15rem] leading-tight text-accent whitespace-nowrap">
                <CountUpNumber
                  value={data.summary.totalRevenue}
                  formatter={(v) => formatVnd(v, locale)}
                />
              </p>
            </div>
            <div className="min-w-0 overflow-hidden border border-line bg-surface p-6">
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                {t('admin:stats.completedOrders')}
              </p>
              <p className="mt-4 font-display text-2xl lg:text-3xl xl:text-[2.15rem] leading-tight text-ink whitespace-nowrap">
                <CountUpNumber
                  value={data.summary.completedOrders}
                  formatter={(v) => new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : locale).format(v)}
                />
              </p>
            </div>
            <div className="min-w-0 overflow-hidden border border-line bg-surface p-6">
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                {t('admin:stats.avgOrderValue')}
              </p>
              <p className="mt-4 font-display text-2xl lg:text-3xl xl:text-[2.15rem] leading-tight text-ink whitespace-nowrap">
                <CountUpNumber
                  value={data.summary.averageOrderValue}
                  formatter={(v) => formatVnd(v, locale)}
                />
              </p>
            </div>
          </div>

          {/* Charts Row: Editorial Revenue Line + Order Bar */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="border border-line bg-surface p-6 space-y-4">
              <div className="flex items-baseline justify-between border-b border-line pb-3">
                <h2 className="font-display text-2xl text-ink">{t('admin:stats.revenueTrend')}</h2>
                <span className="font-mono text-[11px] text-ink-muted uppercase tracking-[0.16em]">
                  VND · Daily
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.daily} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
                    <CartesianGrid stroke="#E6E4DF" strokeDasharray="2 4" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => v.slice(5)}
                      tick={{ fontSize: 10, fill: '#6B6A66', fontFamily: 'IBM Plex Mono' }}
                      axisLine={{ stroke: '#E6E4DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 10, fill: '#6B6A66', fontFamily: 'IBM Plex Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E6E4DF',
                        borderRadius: '2px',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: '11px',
                      }}
                      formatter={(value: number) => [formatVnd(value, locale), 'Revenue']}
                    />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#3F5B4A"
                      strokeWidth={1.75}
                      dot={false}
                      activeDot={{ r: 4, fill: '#3F5B4A', stroke: '#FAFAF7', strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="border border-line bg-surface p-6 space-y-4">
              <div className="flex items-baseline justify-between border-b border-line pb-3">
                <h2 className="font-display text-2xl text-ink">{t('admin:stats.ordersByDay')}</h2>
                <span className="font-mono text-[11px] text-ink-muted uppercase tracking-[0.16em]">
                  Completed
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.daily} margin={{ top: 12, right: 12, left: 0, bottom: 4 }}>
                    <CartesianGrid stroke="#E6E4DF" strokeDasharray="2 4" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(v: string) => v.slice(5)}
                      tick={{ fontSize: 10, fill: '#6B6A66', fontFamily: 'IBM Plex Mono' }}
                      axisLine={{ stroke: '#E6E4DF' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#6B6A66', fontFamily: 'IBM Plex Mono' }}
                      axisLine={false}
                      tickLine={false}
                      width={34}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E6E4DF',
                        borderRadius: '2px',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: '11px',
                      }}
                    />
                    <Bar
                      dataKey="orders"
                      fill="#3F5B4A"
                      fillOpacity={0.85}
                      radius={[1, 1, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Top 10 Bestsellers + Order Type Share */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-7 border border-line bg-surface p-6 space-y-4">
              <h2 className="font-display text-2xl text-ink border-b border-line pb-3">
                {t('admin:stats.topItems')}
              </h2>
              <ol className="divide-y divide-line">
                {data.topItems.map((item, idx) => (
                  <li key={item.name} className="py-3 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate">
                        <span className="font-mono text-xs text-accent mr-2.5">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-ink">{item.name}</span>
                      </span>
                      <span className="font-mono text-xs text-ink-muted shrink-0 tabular-nums">
                        {item.quantity} cups · {formatVnd(item.revenue, locale)}
                      </span>
                    </div>
                    <div className="h-1 bg-paper overflow-hidden">
                      <div
                        className="h-full bg-accent"
                        style={{ width: `${Math.round((item.quantity / maxTopQty) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="xl:col-span-5 border border-line bg-surface p-6 space-y-5">
              <h2 className="font-display text-2xl text-ink border-b border-line pb-3">
                {t('admin:stats.orderTypeShare')}
              </h2>

              {/* Editorial segmented proportion bar */}
              <div className="h-4 w-full flex overflow-hidden border border-line">
                {data.orderTypes.map((ot, idx) => (
                  <div
                    key={ot.type}
                    style={{
                      width: `${ot.sharePct}%`,
                      opacity: idx === 0 ? 1 : idx === 1 ? 0.65 : 0.35,
                    }}
                    className="h-full bg-accent"
                    title={`${ot.type}: ${ot.sharePct}%`}
                  />
                ))}
              </div>

              <div className="divide-y divide-line border-t border-line">
                {data.orderTypes.map((ot, idx) => (
                  <div key={ot.type} className="py-3.5 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 bg-accent inline-block"
                        style={{ opacity: idx === 0 ? 1 : idx === 1 ? 0.65 : 0.35 }}
                      />
                      <span className="text-ink">
                        {t(`checkout:orderType.${ot.type}`)}
                      </span>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums">
                      <span className="text-ink">{ot.sharePct}%</span>
                      <span className="block text-ink-muted">
                        {ot.count} · {formatVnd(ot.revenue, locale)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Peak Hours Heatmap (Weekday × Hour) */}
          <section className="border border-line bg-surface p-6 space-y-4 overflow-x-auto">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl text-ink">{t('admin:stats.peakHours')}</h2>
              <span className="font-mono text-[11px] text-ink-muted uppercase tracking-[0.16em]">
                07:00 — 21:00 · Asia/Ho_Chi_Minh
              </span>
            </div>

            <div className="min-w-[680px]">
              <div className="grid grid-cols-[56px_repeat(15,minmax(0,1fr))] gap-1 mb-1">
                <div />
                {HOURS.map((h) => (
                  <div
                    key={h}
                    className="text-center font-mono text-[10px] text-ink-muted tabular-nums"
                  >
                    {String(h).padStart(2, '0')}h
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                {WEEKDAY_LABELS.map((dayLabel, wIdx) => (
                  <div
                    key={dayLabel}
                    className="grid grid-cols-[56px_repeat(15,minmax(0,1fr))] gap-1 items-center"
                  >
                    <span className="font-mono text-[11px] text-ink-muted">{dayLabel}</span>
                    {HOURS.map((h) => {
                      const count = heatLookup.get(`${wIdx}-${h}`) ?? 0;
                      const ratio = data.maxHeat > 0 ? count / data.maxHeat : 0;
                      const bgOpacity =
                        count === 0 ? 0.04 : Math.max(0.16, Math.min(0.95, ratio));
                      return (
                        <div
                          key={h}
                          title={`${dayLabel} ${String(h).padStart(2, '0')}:00 — ${count} orders`}
                          style={{ backgroundColor: `rgba(63, 91, 74, ${bgOpacity.toFixed(2)})` }}
                          className="aspect-square border border-line/60 flex items-center justify-center font-mono text-[10px] tabular-nums"
                        >
                          <span className={ratio > 0.55 ? 'text-paper' : 'text-ink/70'}>
                            {count > 0 ? count : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
