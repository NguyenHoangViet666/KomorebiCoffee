import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BellRing, CheckCircle2, Receipt, UtensilsCrossed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { formatShopDateTime, formatVnd, normalizeLocale } from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import type { TrackedOrderDto } from '@/pages/OrderTrackingPage';
import { MenuPage } from '@/pages/MenuPage';
import { Badge, Button, Skeleton } from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { ErrorState } from '@/components/ui/EditorialIllustrations';

interface TableInfo {
  id: string;
  code: string;
  name: string;
  seats: number;
  area: string | null;
  qrToken: string;
}

export function TableDineInPage() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const { t, i18n } = useTranslation(['common', 'checkout']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);

  const setDineInTable = useCartStore((s) => s.setDineInTable);
  const pushToast = useUIStore((s) => s.pushToast);

  const [cooldownSec, setCooldownSec] = useState(0);
  const [calling, setCalling] = useState(false);
  const [showOrders, setShowOrders] = useState(false);

  const {
    data: tableData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['table-by-token', qrToken],
    queryFn: () => apiFetch<{ table: TableInfo }>(`/api/tables/by-token/${qrToken}`),
    enabled: Boolean(qrToken),
    retry: false,
  });

  const { data: ordersData, refetch: refetchOrders } = useQuery({
    queryKey: ['table-orders', qrToken],
    queryFn: () =>
      apiFetch<{ orders: TrackedOrderDto[] }>(`/api/tables/by-token/${qrToken}/orders`),
    enabled: Boolean(tableData?.table),
  });

  // Activate Dine-In mode in cart store (or clear stale table on invalid QR)
  useEffect(() => {
    if (isError) {
      setDineInTable(null);
      return;
    }
    const tbl = tableData?.table;
    if (!tbl) return;
    setDineInTable({
      tableId: tbl.id,
      code: tbl.code,
      name: tbl.name,
      area: tbl.area,
      qrToken: tbl.qrToken,
    });
  }, [isError, tableData, setDineInTable]);

  // Countdown tick for anti-spam Call Staff button
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  // Realtime Socket.IO room for table:<qrToken>
  useEffect(() => {
    if (!qrToken || !tableData?.table) return;
    const socket = getSocket();

    const join = () => {
      socket.emit('join:table', qrToken);
      void refetchOrders();
    };
    const onOrderUpdated = () => void refetchOrders();
    const onCallResolved = () => {
      pushToast({ message: t('common:dineIn.callResolved'), variant: 'success' });
    };

    if (socket.connected) join();
    socket.on('connect', join);
    socket.on('order:updated', onOrderUpdated);
    socket.on('staffcall:resolved', onCallResolved);

    return () => {
      socket.off('connect', join);
      socket.off('order:updated', onOrderUpdated);
      socket.off('staffcall:resolved', onCallResolved);
    };
  }, [qrToken, tableData, refetchOrders, pushToast, t]);

  const handleCallStaff = async () => {
    if (!qrToken || cooldownSec > 0) return;
    setCalling(true);
    try {
      const res = await apiFetch<{ cooldownSec: number }>(
        `/api/tables/by-token/${qrToken}/call-staff`,
        { method: 'POST' },
      );
      setCooldownSec(res.cooldownSec ?? 60);
      pushToast({ message: t('common:dineIn.callSent'), variant: 'success' });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'STAFF_CALL_COOLDOWN') {
        const retry = (err.details as { retryAfterSec?: number } | undefined)?.retryAfterSec ?? 60;
        setCooldownSec(retry);
        pushToast({
          message: t('common:dineIn.callCooldown', { seconds: retry }),
          variant: 'error',
        });
      } else {
        pushToast({ message: t('common:errors.genericDesc'), variant: 'error' });
      }
    } finally {
      setCalling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-14 space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !tableData?.table) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20">
        <ErrorState
          title={t('common:dineIn.invalidQr')}
          description={t('common:notFound.desc')}
          action={
            <Link to="/menu" className={buttonClasses('primary', 'md')}>
              {t('common:nav.menu')}
            </Link>
          }
        />
      </div>
    );
  }

  const table = tableData.table;
  const tableOrders = ordersData?.orders ?? [];

  return (
    <div>
      {/* Dine-In Table Command Strip */}
      <section className="border-b border-line bg-accent-soft/65">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 bg-accent text-paper flex items-center justify-center shrink-0">
              <UtensilsCrossed size={18} strokeWidth={1.25} />
            </div>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                {t('common:dineIn.banner', { table: table.name })}
              </p>
              <p className="text-sm text-ink-muted">
                {table.code}
                {table.area ? ` · ${table.area}` : ''} ·{' '}
                {t('common:dineIn.seats', { count: table.seats })}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowOrders((o) => !o)}
            >
              <Receipt size={14} strokeWidth={1.25} />
              <span>
                {t('common:dineIn.myOrders')} ({tableOrders.length})
              </span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              loading={calling}
              disabled={cooldownSec > 0}
              onClick={() => void handleCallStaff()}
            >
              {cooldownSec > 0 ? (
                <>
                  <CheckCircle2 size={14} strokeWidth={1.25} />
                  <span>{t('common:dineIn.callCooldown', { seconds: cooldownSec })}</span>
                </>
              ) : (
                <>
                  <BellRing size={14} strokeWidth={1.25} />
                  <span>{t('common:dineIn.callStaff')}</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Collapsible Session Orders */}
        {showOrders && (
          <div className="border-t border-line bg-surface">
            <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-6 space-y-3">
              <h2 className="font-display text-xl text-ink">{t('common:dineIn.myOrders')}</h2>
              {tableOrders.length === 0 ? (
                <p className="text-sm text-ink-muted">{t('common:dineIn.noOrders')}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {tableOrders.map((ord) => (
                    <Link
                      key={ord.id}
                      to={`/orders/track/${ord.trackingToken}`}
                      className="border border-line bg-paper p-4 hover:border-accent transition-colors block space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-ink">{ord.code}</span>
                        <Badge tone={ord.status === 'CANCELLED' ? 'danger' : 'accent'}>
                          {t(`checkout:status.${ord.status}`)}
                        </Badge>
                      </div>
                      <p className="text-xs text-ink-muted truncate">
                        {ord.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(', ')}
                      </p>
                      <div className="flex items-center justify-between font-mono text-xs pt-1 border-t border-line">
                        <span>{formatVnd(ord.total, locale)}</span>
                        <span className="text-ink-muted">
                          {formatShopDateTime(ord.createdAt, locale, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Embedded Full Menu directly inside Table Dine-In view */}
      <MenuPage />
    </div>
  );
}
