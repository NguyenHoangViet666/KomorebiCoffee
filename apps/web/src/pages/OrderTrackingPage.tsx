import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Clock, Radio, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatShopDateTime,
  formatVnd,
  normalizeLocale,
  type OrderStatus,
} from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useUIStore } from '@/stores/uiStore';
import { playOrderSuccessBell } from '@/lib/sound';
import { useReducedMotionPref } from '@/lib/motion';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { ErrorState } from '@/components/ui/EditorialIllustrations';

export interface TrackedOrderDto {
  id: string;
  code: string;
  type: 'PICKUP' | 'DELIVERY' | 'DINE_IN';
  status: OrderStatus;
  customerName: string | null;
  phone: string | null;
  address: string | null;
  note: string | null;
  scheduledFor: string | null;
  subtotal: number;
  voucherCode?: string | null;
  discountAmount?: number;
  deliveryFee: number;
  total: number;
  paymentMethod: 'MOCK_CARD' | 'MOCK_EWALLET' | 'CASH';
  paymentStatus: 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED';
  trackingToken: string;
  createdAt: string;
  table?: { code: string; name: string; area: string | null } | null;
  items: Array<{
    id: string;
    nameSnapshot: string;
    unitPrice: number;
    quantity: number;
    optionsSnapshot: Array<{ group: string; name: string; priceDelta: number }>;
    note: string | null;
    lineTotal: number;
  }>;
  statusHistory: Array<{
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    createdAt: string;
  }>;
}

const TIMELINE_STEPS: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
];

function PourOverBrewVisual({ label, hint }: { label: string; hint: string }) {
  const reduced = useReducedMotionPref();
  return (
    <div className="mt-6 pt-6 border-t border-line flex flex-col sm:flex-row items-center gap-6 bg-paper/70 p-5 border">
      <svg
        viewBox="0 0 120 96"
        className="w-28 h-24 shrink-0 text-accent"
        fill="none"
        aria-hidden="true"
      >
        {/* Minimalist gooseneck kettle spout */}
        <path
          d="M14 26 C26 24, 34 18, 46 18 L52 18"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Animated water pour stream into V60 dripper */}
        <motion.path
          d="M52 19 C54 30, 56 40, 58 50"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeDasharray="4 4"
          animate={reduced ? undefined : { strokeDashoffset: [0, -16] }}
          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
        />
        {/* V60 dripper + carafe */}
        <path
          d="M40 42 H76 L64 60 H52 Z"
          stroke="#1C1C1A"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path
          d="M44 60 H72 L78 86 H38 Z"
          stroke="#1C1C1A"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Gently breathing brewed coffee surface */}
        <motion.path
          d="M42 74 Q58 71 74 74 L76 84 H40 Z"
          fill="currentColor"
          fillOpacity="0.22"
          animate={reduced ? undefined : { opacity: [0.18, 0.35, 0.18] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Rising warm steam wisps */}
        {[50, 60, 70].map((cx, i) => (
          <motion.path
            key={cx}
            d={`M${cx} 36 Q${cx - 3} 28 ${cx + 2} 20`}
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            initial={{ opacity: 0.25, y: 2 }}
            animate={reduced ? undefined : { opacity: [0.15, 0.75, 0.15], y: [3, -6, 3] }}
            transition={{
              duration: 2.6,
              delay: i * 0.45,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </svg>
      <div className="space-y-1 text-center sm:text-left">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
          92°C · SLOW BAR IN PROGRESS
        </p>
        <p className="font-display text-xl text-ink">{label}</p>
        <p className="text-xs text-ink-muted">{hint}</p>
      </div>
    </div>
  );
}

export function OrderTrackingPage() {
  const { trackingToken } = useParams<{ trackingToken: string }>();
  const { t, i18n } = useTranslation(['checkout', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const soundEnabled = useUIStore((s) => s.soundEnabled);

  const [socketConnected, setSocketConnected] = useState(false);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [retryCard, setRetryCard] = useState('4242 4242 4242 4242');
  const [retryingPay, setRetryingPay] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['order-track', trackingToken],
    queryFn: () =>
      apiFetch<{ order: TrackedOrderDto }>(`/api/orders/track/${trackingToken}`),
    enabled: Boolean(trackingToken),
  });

  // Realtime Socket.IO subscription + reconnect API resync (spec 10)
  useEffect(() => {
    if (!trackingToken) return;
    const socket = getSocket();

    const joinAndSync = () => {
      setSocketConnected(true);
      socket.emit('join:order', trackingToken);
      void refetch();
    };

    const onDisconnect = () => setSocketConnected(false);

    const onOrderUpdated = (updated: TrackedOrderDto) => {
      if (updated.trackingToken === trackingToken) {
        queryClient.setQueryData(['order-track', trackingToken], { order: updated });
      }
    };

    if (socket.connected) {
      joinAndSync();
    }

    socket.on('connect', joinAndSync);
    socket.on('disconnect', onDisconnect);
    socket.on('order:updated', onOrderUpdated);

    return () => {
      socket.off('connect', joinAndSync);
      socket.off('disconnect', onDisconnect);
      socket.off('order:updated', onOrderUpdated);
    };
  }, [trackingToken, queryClient, refetch]);

  const order = data?.order;

  const handleCancelOrder = async () => {
    if (!trackingToken) return;
    setCancelling(true);
    try {
      const res = await apiFetch<{ order: TrackedOrderDto }>(
        `/api/orders/track/${trackingToken}/cancel`,
        { method: 'POST' },
      );
      queryClient.setQueryData(['order-track', trackingToken], res);
      setConfirmCancelOpen(false);
      pushToast({ message: t('checkout:status.CANCELLED') });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      pushToast({ message: msg, variant: 'error' });
    } finally {
      setCancelling(false);
    }
  };

  const handleRetryPayment = async () => {
    if (!order) return;
    setRetryingPay(true);
    try {
      const res = await apiFetch<{ order: TrackedOrderDto }>(
        `/api/payments/${order.id}/mock`,
        {
          method: 'POST',
          body: JSON.stringify({ method: 'MOCK_CARD', cardNumber: retryCard }),
        },
      );
      queryClient.setQueryData(['order-track', trackingToken], { order: res.order });
      playOrderSuccessBell(soundEnabled);
      pushToast({ message: t('checkout:paymentStatus.PAID'), variant: 'success' });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      pushToast({ message: msg, variant: 'error' });
    } finally {
      setRetryingPay(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-5 md:px-10 py-14 space-y-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-14 w-72" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="max-w-2xl mx-auto px-5 md:px-10 py-16">
        <ErrorState
          title={t('common:errors.genericTitle')}
          description={t('common:errors.genericDesc')}
          action={
            <Link to="/menu" className={buttonClasses('primary', 'md')}>
              {t('common:nav.menu')}
            </Link>
          }
        />
      </div>
    );
  }

  const currentStepIdx = TIMELINE_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'CANCELLED';

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-10 py-12 md:py-16 space-y-10">
      <EditorialIndex label={t('checkout:tracking.eyebrow')} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink-muted">
            {formatShopDateTime(order.createdAt, locale)}
          </p>
          <h1 className="mt-2 font-display text-h1 md:text-display text-ink tabular-nums">
            {order.code}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={isCancelled ? 'danger' : 'accent'}>
              {t(`checkout:status.${order.status}`)}
            </Badge>
            <Badge tone={order.paymentStatus === 'PAID' ? 'accent' : order.paymentStatus === 'FAILED' ? 'danger' : 'neutral'}>
              {t(`checkout:payment.${order.paymentMethod}`)} ·{' '}
              {t(`checkout:paymentStatus.${order.paymentStatus}`)}
            </Badge>
            <Badge tone="neutral">
              {t(`checkout:orderType.${order.type}`)}
              {order.table ? ` · ${order.table.name}` : ''}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {socketConnected && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
              <Radio size={13} strokeWidth={1.5} className="animate-pulse" />
              {t('checkout:tracking.liveConnected')}
            </span>
          )}
          {order.status === 'PENDING' && (
            <Button variant="danger" size="sm" onClick={() => setConfirmCancelOpen(true)}>
              {t('checkout:tracking.cancelOrder')}
            </Button>
          )}
        </div>
      </div>

      {/* Retry payment panel if demo card failed */}
      {order.paymentStatus === 'FAILED' && !isCancelled && (
        <div className="border border-danger/40 bg-surface p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl text-danger">
              {t('checkout:payment.failedTitle')}
            </h2>
            <Badge tone="accent">{t('checkout:payment.demoBadge')}</Badge>
          </div>
          <p className="text-sm text-ink-muted">{t('checkout:payment.failedDesc')}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={retryCard}
              onChange={(e) => setRetryCard(e.target.value)}
              className="flex-1 px-3.5 py-2.5 bg-paper border border-line font-mono text-sm"
            />
            <Button
              variant="primary"
              loading={retryingPay}
              onClick={() => void handleRetryPayment()}
            >
              {t('checkout:payment.retryPayment')}
            </Button>
          </div>
          <p className="font-mono text-[11px] text-ink-muted">{t('checkout:payment.cardHint')}</p>
        </div>
      )}

      {/* Realtime Editorial Timeline */}
      <section className="border border-line bg-surface p-6 md:p-8">
        {isCancelled ? (
          <div className="flex items-center gap-4 text-danger">
            <XCircle size={28} strokeWidth={1.25} />
            <div>
              <h2 className="font-display text-2xl">{t('checkout:status.CANCELLED')}</h2>
              <p className="font-mono text-xs text-ink-muted mt-1">
                {order.statusHistory[order.statusHistory.length - 1]
                  ? formatShopDateTime(
                      order.statusHistory[order.statusHistory.length - 1]!.createdAt,
                      locale,
                    )
                  : ''}
              </p>
            </div>
          </div>
        ) : (
          <ol className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {TIMELINE_STEPS.map((step, idx) => {
              const reached = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;
              const historyEntry = order.statusHistory.find((h) => h.toStatus === step);
              return (
                <li
                  key={step}
                  className={`p-4 border transition-colors ${
                    isCurrent
                      ? 'border-accent bg-accent-soft'
                      : reached
                        ? 'border-line bg-paper'
                        : 'border-line/60 bg-surface opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-ink-muted">
                      0{idx + 1}
                    </span>
                    {reached ? (
                      <Check size={15} strokeWidth={1.5} className="text-accent" />
                    ) : (
                      <Clock size={14} strokeWidth={1.25} className="text-ink-muted" />
                    )}
                  </div>
                  <p className="mt-3 font-display text-lg text-ink">
                    {t(`checkout:status.${step}`)}
                  </p>
                  {historyEntry && (
                    <p className="mt-1 font-mono text-[10px] text-ink-muted tabular-nums">
                      {formatShopDateTime(historyEntry.createdAt, locale, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {order.status === 'PREPARING' && (
          <PourOverBrewVisual
            label={t('checkout:status.PREPARING')}
            hint={t('checkout:tracking.brewingHint')}
          />
        )}
      </section>

      {/* Receipt snapshot + Customer info */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <section className="md:col-span-7 border border-line bg-surface p-6 space-y-4">
          <h2 className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted border-b border-line pb-3">
            {t('checkout:summary.title')}
          </h2>
          <ul className="divide-y divide-line">
            {order.items.map((item) => (
              <li key={item.id} className="py-3.5 flex justify-between gap-4">
                <div>
                  <p className="font-display text-lg text-ink">
                    <span className="font-mono text-xs text-accent mr-2">{item.quantity}×</span>
                    {item.nameSnapshot}
                  </p>
                  {Array.isArray(item.optionsSnapshot) && item.optionsSnapshot.length > 0 && (
                    <p className="text-xs text-ink-muted mt-0.5">
                      {item.optionsSnapshot.map((o) => o.name).join(' · ')}
                    </p>
                  )}
                  {item.note && <p className="text-xs italic text-ink-muted">“{item.note}”</p>}
                </div>
                <span className="font-mono text-sm text-ink tabular-nums shrink-0">
                  {formatVnd(item.lineTotal, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-line pt-4 space-y-1.5 text-sm">
            {(order.discountAmount ?? 0) > 0 && (
              <div className="flex justify-between text-accent">
                <span>
                  {t('checkout:summary.discount')}
                  {order.voucherCode ? ` (${order.voucherCode})` : ''}
                </span>
                <span className="font-mono tabular-nums">
                  −{formatVnd(order.discountAmount ?? 0, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>{t('checkout:summary.deliveryFee')}</span>
              <span className="font-mono tabular-nums">
                {order.deliveryFee === 0
                  ? t('checkout:summary.free')
                  : formatVnd(order.deliveryFee, locale)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-line">
              <span className="font-mono text-caption uppercase tracking-[0.18em]">
                {t('checkout:summary.total')}
              </span>
              <span className="font-display text-3xl text-ink tabular-nums">
                {formatVnd(order.total, locale)}
              </span>
            </div>
          </div>
        </section>

        <aside className="md:col-span-5 border border-line bg-paper p-6 space-y-3 text-sm">
          <h2 className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted border-b border-line pb-3">
            {t('checkout:orderType.label')}
          </h2>
          {order.customerName && (
            <p>
              <span className="text-ink-muted">{t('checkout:fields.name')}: </span>
              <span className="text-ink">{order.customerName}</span>
            </p>
          )}
          {order.phone && (
            <p>
              <span className="text-ink-muted">{t('checkout:fields.phone')}: </span>
              <span className="font-mono text-ink">{order.phone}</span>
            </p>
          )}
          {order.address && (
            <p>
              <span className="text-ink-muted">{t('checkout:fields.address')}: </span>
              <span className="text-ink">{order.address}</span>
            </p>
          )}
          {order.note && (
            <p>
              <span className="text-ink-muted">{t('checkout:fields.note')}: </span>
              <span className="italic text-ink">{order.note}</span>
            </p>
          )}
          <div className="pt-4">
            <Link to="/menu" className={buttonClasses('secondary', 'sm', 'w-full')}>
              {t('common:nav.menu')}
            </Link>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancelOpen}
        title={t('checkout:tracking.cancelConfirmTitle', { code: order.code })}
        description={t('checkout:tracking.cancelConfirmDesc')}
        confirmLabel={t('checkout:tracking.cancelOrder')}
        cancelLabel={t('common:actions.cancel')}
        danger
        loading={cancelling}
        onConfirm={() => void handleCancelOrder()}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  );
}
