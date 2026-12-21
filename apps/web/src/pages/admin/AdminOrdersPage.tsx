import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowRight,
  Banknote,
  Columns3,
  GripVertical,
  List,
  Printer,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  canTransitionOrderStatus,
  formatShopDateTime,
  formatVnd,
  normalizeLocale,
  ORDER_TYPES,
  type OrderStatus,
  type OrderType,
} from '@komorebi/shared';
import { ApiError, apiFetch, fetchCurrentUser } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { playAdminAlertSound } from '@/lib/sound';
import { useUIStore } from '@/stores/uiStore';
import type { TrackedOrderDto } from '@/pages/OrderTrackingPage';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';

const KANBAN_COLUMNS: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY',
  'COMPLETED',
];

const NEXT_PRIMARY_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PREPARING',
  PREPARING: 'READY',
  READY: 'COMPLETED',
};

interface AdminOrdersResponse {
  orders: TrackedOrderDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function DraggableOrderCard({
  order,
  highlighted,
  userRole,
  onSelect,
  onAdvance,
  onRequestCancel,
  locale,
}: {
  order: TrackedOrderDto;
  highlighted: boolean;
  userRole: 'STAFF' | 'ADMIN';
  onSelect: (o: TrackedOrderDto) => void;
  onAdvance: (o: TrackedOrderDto, next: OrderStatus) => void;
  onRequestCancel: (o: TrackedOrderDto) => void;
  locale: ReturnType<typeof normalizeLocale>;
}) {
  const { t } = useTranslation(['admin', 'checkout']);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: order.id,
    data: { order },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform), zIndex: 50 }
    : undefined;

  const nextStatus = NEXT_PRIMARY_STATUS[order.status];
  const canCancel = canTransitionOrderStatus(order.status, 'CANCELLED', userRole);

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`border bg-surface p-3.5 space-y-2.5 transition-all duration-200 ${
        isDragging ? 'opacity-70 shadow-overlay border-accent' : 'border-line'
      } ${highlighted ? 'ring-2 ring-accent bg-accent-soft/40' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelect(order)}
          className="text-left min-w-0 group"
        >
          <p className="font-mono text-xs font-medium text-ink group-hover:text-accent whitespace-nowrap">
            {order.code}
          </p>
          <p className="text-xs text-ink-muted truncate mt-0.5">
            {order.table
              ? order.customerName && order.customerName !== order.table.name
                ? `${order.table.name} · ${order.customerName}`
                : order.table.name
              : order.customerName ?? 'Guest'}
          </p>
        </button>

        <button
          type="button"
          aria-label="Drag order card"
          {...listeners}
          {...attributes}
          className="p-1 text-ink-muted hover:text-ink cursor-grab active:cursor-grabbing"
        >
          <GripVertical size={15} strokeWidth={1.25} />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Badge tone="neutral" className="whitespace-nowrap">
          {t(`checkout:orderType.${order.type}`)}
        </Badge>
        <Badge
          className="whitespace-nowrap"
          tone={
            order.paymentStatus === 'PAID'
              ? 'accent'
              : order.paymentStatus === 'FAILED'
                ? 'danger'
                : 'neutral'
          }
        >
          {t(`checkout:paymentStatus.${order.paymentStatus}`)}
        </Badge>
      </div>

      <ul className="text-xs text-ink-muted space-y-0.5 border-t border-line pt-2">
        {order.items.slice(0, 3).map((it) => (
          <li key={it.id} className="truncate">
            <span className="font-mono text-ink">{it.quantity}×</span> {it.nameSnapshot}
          </li>
        ))}
        {order.items.length > 3 && (
          <li className="font-mono text-[10px]">+{order.items.length - 3} more</li>
        )}
      </ul>

      <div className="flex items-center justify-between pt-2 border-t border-line">
        <span className="font-mono text-xs text-ink tabular-nums">
          {formatVnd(order.total, locale)}
        </span>
        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
          {formatShopDateTime(order.createdAt, locale, {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>

      {(nextStatus || canCancel) && (
        <div className="flex items-center gap-1.5 pt-1">
          {nextStatus && (
            <button
              type="button"
              onClick={() => onAdvance(order, nextStatus)}
              className="flex-1 inline-flex items-center justify-center gap-1 py-2 px-2 bg-accent text-paper font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap hover:bg-ink transition-colors"
            >
              <span>{t(`checkout:status.${nextStatus}`)}</span>
              <ArrowRight size={12} strokeWidth={1.5} />
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={() => onRequestCancel(order)}
              title={t('admin:orders.cancelOrder')}
              className="py-2 px-2.5 border border-line text-danger hover:border-danger font-mono text-[10px] uppercase"
            >
              ×
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function DroppableColumn({
  status,
  orders,
  activeDragOrder,
  highlightedIds,
  userRole,
  onSelect,
  onAdvance,
  onRequestCancel,
  locale,
}: {
  status: OrderStatus;
  orders: TrackedOrderDto[];
  activeDragOrder: TrackedOrderDto | null;
  highlightedIds: Set<string>;
  userRole: 'STAFF' | 'ADMIN';
  onSelect: (o: TrackedOrderDto) => void;
  onAdvance: (o: TrackedOrderDto, next: OrderStatus) => void;
  onRequestCancel: (o: TrackedOrderDto) => void;
  locale: ReturnType<typeof normalizeLocale>;
}) {
  const { t } = useTranslation('checkout');
  const isValidTarget = activeDragOrder
    ? canTransitionOrderStatus(activeDragOrder.status, status, userRole)
    : false;

  const { setNodeRef, isOver } = useDroppable({
    id: status,
    disabled: Boolean(activeDragOrder) && !isValidTarget,
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col border min-h-[460px] max-h-[75vh] transition-colors duration-200 ${
        isOver && isValidTarget
          ? 'border-accent bg-accent-soft/60'
          : isValidTarget
            ? 'border-accent/60 bg-paper'
            : 'border-line bg-paper/70'
      }`}
    >
      <div className="px-3.5 py-3 border-b border-line bg-surface flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
          {t(`status.${status}`)}
        </span>
        <span className="font-mono text-xs text-accent tabular-nums">{orders.length}</span>
      </div>

      <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
        {orders.map((order) => (
          <DraggableOrderCard
            key={order.id}
            order={order}
            highlighted={highlightedIds.has(order.id)}
            userRole={userRole}
            onSelect={onSelect}
            onAdvance={onAdvance}
            onRequestCancel={onRequestCancel}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}

export function AdminOrdersPage() {
  const { t, i18n } = useTranslation(['admin', 'checkout', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const queryClient = useQueryClient();

  const adminSoundEnabled = useUIStore((s) => s.adminSoundEnabled);
  const toggleAdminSound = useUIStore((s) => s.toggleAdminSound);
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });
  const userRole: 'STAFF' | 'ADMIN' = authData?.user?.role === 'ADMIN' ? 'ADMIN' : 'STAFF';

  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [typeFilter, setTypeFilter] = useState<OrderType | ''>('');
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState<TrackedOrderDto | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TrackedOrderDto | null>(null);
  const [activeDragOrder, setActiveDragOrder] = useState<TrackedOrderDto | null>(null);
  const [highlightedIds, setHighlightedIds] = useState<Set<string>>(new Set());

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const queryParams = useMemo(() => {
    const p = new URLSearchParams();
    p.set('view', view);
    if (typeFilter) p.set('type', typeFilter);
    if (search.trim()) p.set('q', search.trim());
    if (view === 'list') {
      p.set('page', String(page));
      p.set('limit', '15');
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) p.set('from', dateFrom);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) p.set('to', dateTo);
    }
    return p.toString();
  }, [view, typeFilter, search, page, dateFrom, dateTo]);

  const queryKey = useMemo(() => ['admin-orders', queryParams], [queryParams]);

  const { data, isLoading, refetch } = useQuery({
    queryKey,
    queryFn: () => apiFetch<AdminOrdersResponse>(`/api/admin/orders?${queryParams}`),
  });

  // Realtime Socket.IO order stream
  useEffect(() => {
    const socket = getSocket();

    const onCreated = (newOrder: TrackedOrderDto) => {
      playAdminAlertSound(adminSoundEnabled);
      setHighlightedIds((prev) => new Set(prev).add(newOrder.id));
      setTimeout(() => {
        setHighlightedIds((prev) => {
          const next = new Set(prev);
          next.delete(newOrder.id);
          return next;
        });
      }, 4500);
      void refetch();
    };

    const onUpdated = (updated: TrackedOrderDto) => {
      queryClient.setQueryData<AdminOrdersResponse>(queryKey, (old) => {
        if (!old) return old;
        const exists = old.orders.some((o) => o.id === updated.id);
        return {
          ...old,
          orders: exists
            ? old.orders.map((o) => (o.id === updated.id ? updated : o))
            : [updated, ...old.orders],
        };
      });
      setSelectedOrder((cur) => (cur?.id === updated.id ? updated : cur));
    };

    const onReconnect = () => void refetch();

    socket.on('order:created', onCreated);
    socket.on('order:updated', onUpdated);
    socket.on('connect', onReconnect);

    return () => {
      socket.off('order:created', onCreated);
      socket.off('order:updated', onUpdated);
      socket.off('connect', onReconnect);
    };
  }, [adminSoundEnabled, queryClient, queryKey, refetch]);

  const transitionStatus = async (order: TrackedOrderDto, nextStatus: OrderStatus) => {
    const previousData = queryClient.getQueryData<AdminOrdersResponse>(queryKey);

    // Optimistic UI update per spec 7.5
    queryClient.setQueryData<AdminOrdersResponse>(queryKey, (old) => {
      if (!old) return old;
      return {
        ...old,
        orders: old.orders.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o)),
      };
    });

    try {
      const res = await apiFetch<{ order: TrackedOrderDto }>(
        `/api/admin/orders/${order.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      queryClient.setQueryData<AdminOrdersResponse>(queryKey, (old) =>
        old
          ? { ...old, orders: old.orders.map((o) => (o.id === order.id ? res.order : o)) }
          : old,
      );
      setSelectedOrder((cur) => (cur?.id === order.id ? res.order : cur));
    } catch (err) {
      // Rollback on error
      if (previousData) {
        queryClient.setQueryData(queryKey, previousData);
      }
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      pushToast({ message: msg, variant: 'error' });
    }
  };

  const handleMarkPaid = async (order: TrackedOrderDto) => {
    try {
      const res = await apiFetch<{ order: TrackedOrderDto }>(
        `/api/admin/orders/${order.id}/mark-paid`,
        { method: 'PATCH' },
      );
      setSelectedOrder(res.order);
      void refetch();
      pushToast({ message: t('checkout:paymentStatus.PAID'), variant: 'success' });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      pushToast({ message: msg, variant: 'error' });
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    const ord = event.active.data.current?.order as TrackedOrderDto | undefined;
    setActiveDragOrder(ord ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const ord = activeDragOrder;
    setActiveDragOrder(null);
    const targetStatus = event.over?.id as OrderStatus | undefined;
    if (!ord || !targetStatus || ord.status === targetStatus) return;
    if (!canTransitionOrderStatus(ord.status, targetStatus, userRole)) return;
    void transitionStatus(ord, targetStatus);
  };

  const orders = data?.orders ?? [];

  return (
    <div className="space-y-6">
      {/* Screen UI (hidden when printing 80mm receipt) */}
      <div className="space-y-6 no-print">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
          <div>
            <EditorialIndex label={t('admin:orders.eyebrow')} />
            <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:orders.title')}</h1>
            <p className="mt-1 text-xs text-ink-muted">{t('admin:orders.dragHint')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleAdminSound}
              className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] border border-line bg-surface font-mono text-[11px] uppercase tracking-[0.14em]"
            >
              {adminSoundEnabled ? (
                <Volume2 size={14} strokeWidth={1.25} className="text-accent" />
              ) : (
                <VolumeX size={14} strokeWidth={1.25} className="text-ink-muted" />
              )}
              <span>
                {adminSoundEnabled ? t('admin:orders.soundOn') : t('admin:orders.soundOff')}
              </span>
            </button>

            <div className="inline-flex border border-line bg-surface">
              <button
                type="button"
                onClick={() => setView('kanban')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] font-mono text-[11px] uppercase tracking-[0.14em] ${
                  view === 'kanban' ? 'bg-accent text-paper' : 'text-ink hover:bg-paper'
                }`}
              >
                <Columns3 size={14} strokeWidth={1.25} />
                <span>{t('admin:orders.kanbanView')}</span>
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] font-mono text-[11px] uppercase tracking-[0.14em] border-l border-line ${
                  view === 'list' ? 'bg-accent text-paper' : 'text-ink hover:bg-paper'
                }`}
              >
                <List size={14} strokeWidth={1.25} />
                <span>{t('admin:orders.listView')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              size={14}
              strokeWidth={1.25}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('admin:orders.searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 bg-surface border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as OrderType | '');
              setPage(1);
            }}
            aria-label="Filter by order type"
            className="px-3 py-2 bg-surface border border-line text-sm focus:border-accent focus:outline-none"
          >
            <option value="">{t('admin:orders.allTypes')}</option>
            {ORDER_TYPES.map((ot) => (
              <option key={ot} value={ot}>
                {t(`checkout:orderType.${ot}`)}
              </option>
            ))}
          </select>

          {view === 'list' && (
            <>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                aria-label="From date"
                className="px-3 py-2 bg-surface border border-line font-mono text-xs"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                aria-label="To date"
                className="px-3 py-2 bg-surface border border-line font-mono text-xs"
              />
            </>
          )}
        </div>

        {/* Kanban or Paginated List */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {KANBAN_COLUMNS.map((c) => (
              <Skeleton key={c} className="h-96" />
            ))}
          </div>
        ) : view === 'kanban' ? (
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="overflow-x-auto pb-2">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 lg:min-w-[1160px] gap-3">
                {KANBAN_COLUMNS.map((status) => (
                  <DroppableColumn
                    key={status}
                    status={status}
                    orders={orders.filter((o) => o.status === status)}
                    activeDragOrder={activeDragOrder}
                    highlightedIds={highlightedIds}
                    userRole={userRole}
                    onSelect={setSelectedOrder}
                    onAdvance={(o, next) => void transitionStatus(o, next)}
                    onRequestCancel={setCancelTarget}
                    locale={locale}
                  />
                ))}
              </div>
            </div>
          </DndContext>
        ) : (
          <div className="border border-line bg-surface overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Customer / Table</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => setSelectedOrder(order)}
                    className="cursor-pointer hover:bg-paper transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-ink">{order.code}</td>
                    <td className="py-3 px-4">
                      <span className="text-ink">{order.customerName ?? 'Guest'}</span>
                      {order.phone && (
                        <span className="block font-mono text-[11px] text-ink-muted">
                          {order.phone}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge>{t(`checkout:orderType.${order.type}`)}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={order.status === 'CANCELLED' ? 'danger' : 'accent'}>
                        {t(`checkout:status.${order.status}`)}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs">
                      {t(`checkout:paymentStatus.${order.paymentStatus}`)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatVnd(order.total, locale)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-ink-muted">
                      {formatShopDateTime(order.createdAt, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {data && data.pagination.totalPages > 1 && (
              <div className="px-4 py-3 border-t border-line flex items-center justify-between font-mono text-xs">
                <span className="text-ink-muted">
                  Page {data.pagination.page} / {data.pagination.totalPages} ({data.pagination.total})
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next →
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Order Detail Slide-Over */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedOrder.code}
          className="fixed inset-0 z-[90] bg-ink/35 flex justify-end no-print"
          onClick={() => setSelectedOrder(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-surface border-l border-line shadow-overlay flex flex-col"
          >
            <div className="px-6 py-5 border-b border-line flex items-center justify-between">
              <div>
                <h2 className="font-mono text-lg text-ink">{selectedOrder.code}</h2>
                <p className="font-mono text-xs text-ink-muted">
                  {formatShopDateTime(selectedOrder.createdAt, locale)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
                className="w-10 h-10 flex items-center justify-center text-ink-muted hover:text-ink"
              >
                <X size={18} strokeWidth={1.25} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge tone={selectedOrder.status === 'CANCELLED' ? 'danger' : 'accent'}>
                  {t(`checkout:status.${selectedOrder.status}`)}
                </Badge>
                <Badge>{t(`checkout:orderType.${selectedOrder.type}`)}</Badge>
                <Badge tone={selectedOrder.paymentStatus === 'PAID' ? 'accent' : 'neutral'}>
                  {t(`checkout:payment.${selectedOrder.paymentMethod}`)} ·{' '}
                  {t(`checkout:paymentStatus.${selectedOrder.paymentStatus}`)}
                </Badge>
              </div>

              <div className="border-y border-line py-3 space-y-1">
                <p>
                  <span className="text-ink-muted">{t('admin:common.guest')}: </span>
                  {selectedOrder.customerName}
                </p>
                {selectedOrder.phone && (
                  <p>
                    <span className="text-ink-muted">{t('admin:common.phone')}: </span>
                    <span className="font-mono">{selectedOrder.phone}</span>
                  </p>
                )}
                {selectedOrder.table && (
                  <p>
                    <span className="text-ink-muted">{t('admin:common.table')}: </span>
                    {selectedOrder.table.name} ({selectedOrder.table.code})
                  </p>
                )}
                {selectedOrder.address && (
                  <p>
                    <span className="text-ink-muted">{t('admin:common.address')}: </span>
                    {selectedOrder.address}
                  </p>
                )}
                {selectedOrder.note && (
                  <p className="italic text-ink-muted">“{selectedOrder.note}”</p>
                )}
              </div>

              <ul className="divide-y divide-line">
                {selectedOrder.items.map((it) => (
                  <li key={it.id} className="py-2.5 flex justify-between gap-3">
                    <div>
                      <p className="text-ink">
                        <span className="font-mono text-accent mr-1.5">{it.quantity}×</span>
                        {it.nameSnapshot}
                      </p>
                      {Array.isArray(it.optionsSnapshot) && it.optionsSnapshot.length > 0 && (
                        <p className="text-xs text-ink-muted">
                          {it.optionsSnapshot.map((o) => o.name).join(' · ')}
                        </p>
                      )}
                      {it.note && <p className="text-xs italic text-ink-muted">“{it.note}”</p>}
                    </div>
                    <span className="font-mono text-xs tabular-nums">
                      {formatVnd(it.lineTotal, locale)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-line pt-3 space-y-1">
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>{t('admin:common.subtotal')}</span>
                  <span className="font-mono">{formatVnd(selectedOrder.subtotal, locale)}</span>
                </div>
                {(selectedOrder.discountAmount ?? 0) > 0 && (
                  <div className="flex justify-between text-xs text-accent">
                    <span>
                      {t('admin:common.discount')}
                      {selectedOrder.voucherCode ? ` (${selectedOrder.voucherCode})` : ''}
                    </span>
                    <span className="font-mono">
                      −{formatVnd(selectedOrder.discountAmount ?? 0, locale)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-ink-muted">
                  <span>{t('admin:common.delivery')}</span>
                  <span className="font-mono">{formatVnd(selectedOrder.deliveryFee, locale)}</span>
                </div>
                <div className="flex justify-between font-display text-2xl pt-2">
                  <span>{t('admin:common.total')}</span>
                  <span className="font-mono text-lg">{formatVnd(selectedOrder.total, locale)}</span>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-line bg-paper flex flex-wrap gap-2">
              {selectedOrder.paymentMethod === 'CASH' &&
                selectedOrder.paymentStatus !== 'PAID' &&
                selectedOrder.status !== 'CANCELLED' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void handleMarkPaid(selectedOrder)}
                  >
                    <Banknote size={14} strokeWidth={1.25} />
                    <span>{t('admin:orders.markPaid')}</span>
                  </Button>
                )}

              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer size={14} strokeWidth={1.25} />
                <span>{t('admin:orders.printTicket')}</span>
              </Button>

              {NEXT_PRIMARY_STATUS[selectedOrder.status] && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    void transitionStatus(
                      selectedOrder,
                      NEXT_PRIMARY_STATUS[selectedOrder.status]!,
                    )
                  }
                >
                  {t('admin:orders.advanceTo', {
                    status: t(`checkout:status.${NEXT_PRIMARY_STATUS[selectedOrder.status]}`),
                  })}
                </Button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Dedicated 80mm Thermal Print Ticket (visible ONLY under @media print) */}
      {selectedOrder && (
        <div className="hidden print:block w-[76mm] mx-auto text-ink font-mono text-[11px] leading-snug">
          <div className="text-center border-b border-dashed border-ink pb-2 mb-2">
            <p className="text-sm font-bold">KOMOREBI COFFEE · 木漏れ日</p>
            <p>42 Ly Tu Trong, Q.1, TP.HCM</p>
            <p className="mt-1 font-bold text-xs">{selectedOrder.code}</p>
            <p>{formatShopDateTime(selectedOrder.createdAt, 'vi')}</p>
          </div>
          <p>
            {selectedOrder.type} {selectedOrder.table ? `· ${selectedOrder.table.name}` : ''}
          </p>
          {selectedOrder.customerName && <p>Khach: {selectedOrder.customerName}</p>}
          {selectedOrder.phone && <p>SDT: {selectedOrder.phone}</p>}
          <div className="border-y border-dashed border-ink my-2 py-2 space-y-1">
            {selectedOrder.items.map((it) => (
              <div key={it.id}>
                <div className="flex justify-between">
                  <span>
                    {it.quantity}x {it.nameSnapshot}
                  </span>
                  <span>{formatVnd(it.lineTotal, 'vi')}</span>
                </div>
                {Array.isArray(it.optionsSnapshot) && it.optionsSnapshot.length > 0 && (
                  <p className="pl-3 text-[10px]">
                    + {it.optionsSnapshot.map((o) => o.name).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between">
              <span>Tam tinh</span>
              <span>{formatVnd(selectedOrder.subtotal, 'vi')}</span>
            </div>
            {(selectedOrder.discountAmount ?? 0) > 0 && (
              <div className="flex justify-between">
                <span>
                  Giam gia{selectedOrder.voucherCode ? ` (${selectedOrder.voucherCode})` : ''}
                </span>
                <span>-{formatVnd(selectedOrder.discountAmount ?? 0, 'vi')}</span>
              </div>
            )}
            {selectedOrder.deliveryFee > 0 && (
              <div className="flex justify-between">
                <span>Phi giao hang</span>
                <span>{formatVnd(selectedOrder.deliveryFee, 'vi')}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-xs pt-1">
              <span>TONG CONG</span>
              <span>{formatVnd(selectedOrder.total, 'vi')}</span>
            </div>
            <p className="pt-1 text-[10px]">
              TT: {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus})
            </p>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={t('admin:orders.cancelOrder')}
        description={`${t('admin:orders.confirmCancel')} (${cancelTarget?.code ?? ''})`}
        confirmLabel={t('admin:orders.cancelOrder')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => {
          if (cancelTarget) {
            void transitionStatus(cancelTarget, 'CANCELLED');
            setCancelTarget(null);
          }
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
