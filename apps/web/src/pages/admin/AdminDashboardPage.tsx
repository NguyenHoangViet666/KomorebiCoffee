import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, Check, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatShopDateTime, formatVnd, normalizeLocale } from '@komorebi/shared';
import { apiFetch, fetchCurrentUser } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { playAdminAlertSound } from '@/lib/sound';
import { useUIStore } from '@/stores/uiStore';
import {
  Badge,
  Button,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';

interface StaffCallItem {
  id: string;
  createdAt: string;
  table: { id: string; code: string; name: string; area: string | null };
}

interface DashboardDto {
  ordersToday: number;
  revenueToday?: number;
  pendingOrders: number;
  reservationsToday: number;
  openStaffCalls: StaffCallItem[];
}

export function AdminDashboardPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const queryClient = useQueryClient();
  const adminSoundEnabled = useUIStore((s) => s.adminSoundEnabled);
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch<DashboardDto>('/api/admin/dashboard'),
  });

  // Realtime Socket.IO updates for dashboard KPIs & staff calls
  useEffect(() => {
    const socket = getSocket();
    const onRefresh = () => void refetch();
    const onNewCall = () => {
      playAdminAlertSound(adminSoundEnabled);
      void refetch();
    };
    const onNewOrder = () => {
      playAdminAlertSound(adminSoundEnabled);
      void refetch();
    };

    socket.on('order:created', onNewOrder);
    socket.on('order:updated', onRefresh);
    socket.on('reservation:created', onRefresh);
    socket.on('staffcall:created', onNewCall);
    socket.on('staffcall:resolved', onRefresh);
    socket.on('connect', onRefresh);

    return () => {
      socket.off('order:created', onNewOrder);
      socket.off('order:updated', onRefresh);
      socket.off('reservation:created', onRefresh);
      socket.off('staffcall:created', onNewCall);
      socket.off('staffcall:resolved', onRefresh);
      socket.off('connect', onRefresh);
    };
  }, [refetch, adminSoundEnabled]);

  const resolveCall = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/staff-calls/${id}/resolve`, { method: 'PATCH' }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      pushToast({ message: t('admin:dashboard.resolveCall'), variant: 'success' });
    },
  });

  const isAdmin = authData?.user?.role === 'ADMIN';

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <EditorialIndex label={t('admin:dashboard.eyebrow')} />
          <h1 className="mt-4 font-display text-h1 text-ink">{t('admin:dashboard.title')}</h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/orders" className={buttonClasses('primary', 'sm')}>
            <span>{t('admin:nav.orders')}</span>
            <ArrowUpRight size={14} strokeWidth={1.25} />
          </Link>
          <Link to="/admin/menu" className={buttonClasses('secondary', 'sm')}>
            {t('admin:nav.menu')}
          </Link>
        </div>
      </div>

      {/* KPI Strip — Editorial monumental Mincho figures + small mono labels */}
      {isLoading || !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-line bg-surface p-6">
            <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
              {t('admin:dashboard.ordersToday')}
            </p>
            <p className="mt-4 font-display text-5xl text-ink tabular-nums">{data.ordersToday}</p>
          </div>

          {isAdmin && (
            <div className="border border-line bg-surface p-6">
              <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
                {t('admin:dashboard.revenueToday')}
              </p>
              <p className="mt-4 font-display text-4xl text-accent tabular-nums">
                {formatVnd(data.revenueToday ?? 0, locale)}
              </p>
            </div>
          )}

          <div className="border border-line bg-surface p-6">
            <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
              {t('admin:dashboard.pendingOrders')}
            </p>
            <p className="mt-4 font-display text-5xl text-ink tabular-nums">
              {data.pendingOrders}
            </p>
          </div>

          <div className="border border-line bg-surface p-6">
            <p className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
              {t('admin:dashboard.reservationsToday')}
            </p>
            <p className="mt-4 font-display text-5xl text-ink tabular-nums">
              {data.reservationsToday}
            </p>
          </div>
        </div>
      )}

      {/* Open Staff Calls */}
      <section className="border border-line bg-surface p-6 md:p-7 space-y-5">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <BellRing size={18} strokeWidth={1.25} className="text-accent" />
            <h2 className="font-display text-2xl text-ink">
              {t('admin:dashboard.openStaffCalls')}
            </h2>
          </div>
          <Badge tone={(data?.openStaffCalls.length ?? 0) > 0 ? 'danger' : 'neutral'}>
            {data?.openStaffCalls.length ?? 0}
          </Badge>
        </div>

        {!data || data.openStaffCalls.length === 0 ? (
          <p className="text-sm text-ink-muted py-4">{t('admin:dashboard.noStaffCalls')}</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.openStaffCalls.map((call) => (
              <li
                key={call.id}
                className="py-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-display text-xl text-ink">
                    {call.table.name}{' '}
                    <span className="font-mono text-xs text-ink-muted">({call.table.code})</span>
                  </p>
                  <p className="font-mono text-xs text-ink-muted mt-0.5">
                    {call.table.area ? `${call.table.area} · ` : ''}
                    {formatShopDateTime(call.createdAt, locale)}
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  loading={resolveCall.isPending}
                  onClick={() => resolveCall.mutate(call.id)}
                >
                  <Check size={14} strokeWidth={1.5} />
                  <span>{t('admin:dashboard.resolveCall')}</span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
