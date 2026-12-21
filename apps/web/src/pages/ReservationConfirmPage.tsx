import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatShopDateTime, normalizeLocale, type ReservationStatus } from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { ErrorState } from '@/components/ui/EditorialIllustrations';

export interface ReservationDto {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string | null;
  partySize: number;
  startAt: string;
  durationMin: number;
  status: ReservationStatus;
  note: string | null;
  cancelToken: string;
  table: { id: string; code: string; name: string; seats: number; area: string | null } | null;
}

export function ReservationConfirmPage() {
  const { code } = useParams<{ code: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { t, i18n } = useTranslation(['reservation', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['reservation', code, token],
    queryFn: () =>
      apiFetch<{ reservation: ReservationDto }>(
        `/api/reservations/${encodeURIComponent(code!)}?token=${encodeURIComponent(token)}`,
      ),
    enabled: Boolean(code),
  });

  const handleCancel = async () => {
    if (!code) return;
    setCancelling(true);
    try {
      const res = await apiFetch<{ reservation: ReservationDto }>(
        `/api/reservations/${encodeURIComponent(code)}/cancel?token=${encodeURIComponent(token)}`,
        { method: 'POST' },
      );
      queryClient.setQueryData(['reservation', code, token], res);
      setConfirmOpen(false);
      pushToast({ message: t('reservation:status.CANCELLED') });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-5 py-16 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data?.reservation) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20">
        <ErrorState
          title={t('common:errors.genericTitle')}
          description={t('common:errors.genericDesc')}
          action={
            <Link to="/reservations" className={buttonClasses('primary', 'md')}>
              {t('common:nav.reservations')}
            </Link>
          }
        />
      </div>
    );
  }

  const r = data.reservation;
  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
  const canCancel = ['PENDING', 'CONFIRMED'].includes(r.status);

  return (
    <div className="max-w-2xl mx-auto px-5 md:px-10 py-14 space-y-8">
      <EditorialIndex label={t('reservation:eyebrow')} />

      <div className="border border-line bg-surface p-7 md:p-10 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <p className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              {t('reservation:codeLabel')}
            </p>
            <h1 className="mt-1 font-display text-4xl text-ink tabular-nums">{r.code}</h1>
          </div>
          <Badge tone={r.status === 'CANCELLED' ? 'danger' : 'accent'}>
            {t(`reservation:status.${r.status}`)}
          </Badge>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="font-mono text-xs text-ink-muted">{t('reservation:fields.date')}</dt>
            <dd className="mt-1 font-mono text-ink">{formatShopDateTime(r.startAt, locale)}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-ink-muted">{t('reservation:fields.partySize')}</dt>
            <dd className="mt-1 text-ink">
              {t('reservation:fields.guestsUnit', { count: r.partySize })} ({r.durationMin}m)
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-ink-muted">{t('reservation:assignedTable')}</dt>
            <dd className="mt-1 text-ink">
              {r.table
                ? `${r.table.name} (${r.table.code}${r.table.area ? ` · ${r.table.area}` : ''})`
                : t('reservation:pendingTable')}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs text-ink-muted">{t('reservation:fields.name')}</dt>
            <dd className="mt-1 text-ink">
              {r.name} · <span className="font-mono">{r.phone}</span>
            </dd>
          </div>
        </dl>

        {r.note && (
          <p className="text-sm italic text-ink-muted border-t border-line pt-4">“{r.note}”</p>
        )}

        <div className="border-t border-line pt-5 space-y-2">
          <p className="text-xs text-ink-muted">{t('reservation:cancelLinkHint')}</p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 px-3 py-2 bg-paper border border-line font-mono text-xs text-ink-muted"
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void navigator.clipboard?.writeText(shareUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
            >
              {copied ? <Check size={14} strokeWidth={1.5} /> : <Copy size={14} strokeWidth={1.25} />}
            </Button>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <Link to="/menu" className={buttonClasses('secondary', 'sm')}>
            {t('common:nav.menu')}
          </Link>
          {canCancel && (
            <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
              {t('reservation:cancelReservation')}
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={t('reservation:cancelReservation')}
        description={`${r.code} · ${formatShopDateTime(r.startAt, locale)}`}
        confirmLabel={t('reservation:cancelReservation')}
        cancelLabel={t('common:actions.cancel')}
        danger
        loading={cancelling}
        onConfirm={() => void handleCancel()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
