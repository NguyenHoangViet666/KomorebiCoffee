import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatShopDateTime,
  RESERVATION_STATUSES,
  type ReservationStatus,
} from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useUIStore } from '@/stores/uiStore';
import type { ReservationDto } from '@/pages/ReservationConfirmPage';
import {
  Badge,
  Button,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';

interface AdminResResponse {
  date: string;
  reservations: ReservationDto[];
  tables: Array<{ id: string; code: string; name: string; seats: number; area: string | null }>;
}

const TIMELINE_HOURS = Array.from({ length: 15 }, (_, i) => 7 + i); // 07:00 .. 21:00
const TIMELINE_START_MIN = 7 * 60;
const TIMELINE_TOTAL_MIN = 15 * 60;

function todayVn(): string {
  const vn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return `${vn.getUTCFullYear()}-${String(vn.getUTCMonth() + 1).padStart(2, '0')}-${String(vn.getUTCDate()).padStart(2, '0')}`;
}

function getVnMinutes(iso: string): number {
  const vn = new Date(new Date(iso).getTime() + 7 * 60 * 60 * 1000);
  return vn.getUTCHours() * 60 + vn.getUTCMinutes();
}

export function AdminReservationsPage() {
  const { t } = useTranslation(['admin', 'reservation', 'common']);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [date, setDate] = useState(todayVn);
  const [selected, setSelected] = useState<ReservationDto | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    date: todayVn(),
    time: '14:00',
    partySize: 2,
    name: '',
    phone: '',
    tableId: '',
    note: '',
  });
  const [saving, setSaving] = useState(false);

  const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(date);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-reservations', date],
    enabled: isValidDate,
    queryFn: () =>
      apiFetch<AdminResResponse>(`/api/admin/reservations?date=${encodeURIComponent(date)}`),
  });

  useEffect(() => {
    const socket = getSocket();
    const onEvent = () => void refetch();
    socket.on('reservation:created', onEvent);
    socket.on('reservation:updated', onEvent);
    return () => {
      socket.off('reservation:created', onEvent);
      socket.off('reservation:updated', onEvent);
    };
  }, [refetch]);

  const updateReservation = async (
    id: string,
    patch: { status?: ReservationStatus; tableId?: string | null },
  ) => {
    try {
      const res = await apiFetch<{ reservation: ReservationDto }>(
        `/api/admin/reservations/${id}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
      );
      setSelected(res.reservation);
      void queryClient.invalidateQueries({ queryKey: ['admin-reservations', date] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  const handleCreateForGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/reservations', {
        method: 'POST',
        body: JSON.stringify({
          date: createForm.date,
          time: createForm.time,
          partySize: Number(createForm.partySize),
          name: createForm.name.trim(),
          phone: createForm.phone.trim(),
          tableId: createForm.tableId || null,
          note: createForm.note.trim() || undefined,
        }),
      });
      setCreateOpen(false);
      setDate(createForm.date);
      void queryClient.invalidateQueries({ queryKey: ['admin-reservations'] });
      pushToast({ message: t('reservation:confirmedTitle'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const reservations = data?.reservations ?? [];
  const tables = data?.tables ?? [];
  const unassigned = reservations.filter((r) => !r.table && r.status !== 'CANCELLED');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <EditorialIndex label={t('admin:reservations.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">
            {t('admin:reservations.title')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="Reservation date"
            className="px-3 py-2 bg-surface border border-line font-mono text-sm"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setCreateForm((f) => ({ ...f, date }));
              setCreateOpen(true);
            }}
          >
            <Plus size={14} strokeWidth={1.5} />
            <span>{t('admin:reservations.createForGuest')}</span>
          </Button>
        </div>
      </div>

      {/* Unassigned / Pending Queue */}
      {unassigned.length > 0 && (
        <section className="border border-danger/35 bg-surface p-5 space-y-3">
          <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-danger">
            {t('admin:reservations.unassigned')} ({unassigned.length})
          </h2>
          <div className="flex flex-wrap gap-3">
            {unassigned.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelected(r)}
                className="p-3 border border-line bg-paper hover:border-accent text-left text-xs space-y-1"
              >
                <p className="font-mono text-ink">
                  {formatShopDateTime(r.startAt, 'vi', { hour: '2-digit', minute: '2-digit' })} ·{' '}
                  {r.code}
                </p>
                <p className="text-ink-muted">
                  {r.name} ({r.partySize}p)
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Daily Table Timeline Grid */}
      {isLoading ? (
        <Skeleton className="h-[460px]" />
      ) : (
        <div className="border border-line bg-surface overflow-x-auto">
          <div className="min-w-[920px]">
            {/* Hour header */}
            <div className="grid grid-cols-[160px_1fr] border-b border-line bg-paper">
              <div className="px-3 py-2.5 font-mono text-[11px] uppercase text-ink-muted border-r border-line">
                Table
              </div>
              <div className="grid grid-cols-15 relative">
                <div className="flex">
                  {TIMELINE_HOURS.map((h) => (
                    <div
                      key={h}
                      className="flex-1 py-2.5 px-1 font-mono text-[10px] text-ink-muted border-r border-line/60 last:border-r-0"
                    >
                      {String(h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Table rows */}
            <div className="divide-y divide-line">
              {tables.map((tbl) => {
                const rowRes = reservations.filter((r) => r.table?.id === tbl.id);
                return (
                  <div key={tbl.id} className="grid grid-cols-[160px_1fr] min-h-[54px]">
                    <div className="px-3 py-2 border-r border-line bg-paper/50 flex flex-col justify-center">
                      <span className="font-mono text-xs text-ink">
                        {tbl.code} · {tbl.name}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {tbl.seats} seats {tbl.area ? `· ${tbl.area}` : ''}
                      </span>
                    </div>

                    <div className="relative bg-surface">
                      {/* Hour grid guide lines */}
                      <div className="absolute inset-0 flex pointer-events-none">
                        {TIMELINE_HOURS.map((h) => (
                          <div key={h} className="flex-1 border-r border-line/40 last:border-r-0" />
                        ))}
                      </div>

                      {rowRes.map((r) => {
                        const startMin = getVnMinutes(r.startAt);
                        const leftPct = Math.max(
                          0,
                          ((startMin - TIMELINE_START_MIN) / TIMELINE_TOTAL_MIN) * 100,
                        );
                        const widthPct = Math.min(
                          100 - leftPct,
                          (r.durationMin / TIMELINE_TOTAL_MIN) * 100,
                        );
                        const muted = ['CANCELLED', 'NO_SHOW', 'COMPLETED'].includes(r.status);

                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelected(r)}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                            className={`absolute top-1.5 bottom-1.5 px-2 text-left border overflow-hidden transition-colors ${
                              muted
                                ? 'bg-paper border-line text-ink-muted opacity-60'
                                : r.status === 'SEATED'
                                  ? 'bg-accent text-paper border-accent'
                                  : 'bg-accent-soft text-ink border-accent/60 hover:bg-accent hover:text-paper'
                            }`}
                          >
                            <span className="block font-mono text-[10px] truncate leading-tight">
                              {r.name} ({r.partySize})
                            </span>
                            <span className="block font-mono text-[9px] opacity-80 truncate">
                              {t(`reservation:status.${r.status}`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Detail & Reassign Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selected.code}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-6 space-y-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-xs text-ink-muted">{selected.code}</p>
                <h2 className="font-display text-2xl text-ink">{selected.name}</h2>
                <p className="font-mono text-xs text-ink-muted mt-0.5">
                  {selected.phone} · {selected.partySize} guests ·{' '}
                  {formatShopDateTime(selected.startAt, 'vi')}
                </p>
              </div>
              <button
                type="button"
                aria-label={t('common:actions.close')}
                onClick={() => setSelected(null)}
              >
                <X size={18} strokeWidth={1.25} />
              </button>
            </div>

            {selected.note && (
              <p className="text-sm italic text-ink-muted border-y border-line py-2">
                “{selected.note}”
              </p>
            )}

            <div>
              <label className="block font-mono text-[11px] uppercase text-ink-muted mb-1.5">
                {t('admin:reservations.assignTable')}
              </label>
              <select
                value={selected.table?.id ?? ''}
                onChange={(e) =>
                  void updateReservation(selected.id, { tableId: e.target.value || null })
                }
                className="w-full px-3 py-2 bg-paper border border-line text-sm"
              >
                <option value="">— {t('admin:reservations.unassigned')} —</option>
                {tables.map((tbl) => (
                  <option key={tbl.id} value={tbl.id}>
                    {tbl.code} · {tbl.name} ({tbl.seats} seats)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="font-mono text-[11px] uppercase text-ink-muted mb-2">Status</p>
              <div className="flex flex-wrap gap-1.5">
                {RESERVATION_STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void updateReservation(selected.id, { status: st })}
                    className={`px-2.5 py-1.5 border font-mono text-[11px] uppercase ${
                      selected.status === st
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-paper text-ink hover:border-ink'
                    }`}
                  >
                    {t(`reservation:status.${st}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-line">
              <Badge tone={selected.status === 'CANCELLED' ? 'danger' : 'accent'}>
                {t(`reservation:status.${selected.status}`)}
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>
                {t('common:actions.close')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Reservation for Phone Guest Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('admin:reservations.createForGuest')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateForGuest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl">{t('admin:reservations.createForGuest')}</h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={createForm.date}
                onChange={(e) => setCreateForm((f) => ({ ...f, date: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line font-mono text-xs"
              />
              <input
                type="time"
                required
                step={1800}
                value={createForm.time}
                onChange={(e) => setCreateForm((f) => ({ ...f, time: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line font-mono text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Guest name"
                value={createForm.name}
                onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line text-sm"
              />
              <input
                type="tel"
                required
                placeholder="0912345678"
                value={createForm.phone}
                onChange={(e) => setCreateForm((f) => ({ ...f, phone: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                max={12}
                required
                value={createForm.partySize}
                onChange={(e) => setCreateForm((f) => ({ ...f, partySize: Number(e.target.value) }))}
                className="px-3 py-2 bg-paper border border-line font-mono text-sm"
              />
              <select
                value={createForm.tableId}
                onChange={(e) => setCreateForm((f) => ({ ...f, tableId: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line text-xs"
              >
                <option value="">Auto-assign table</option>
                {tables.map((tbl) => (
                  <option key={tbl.id} value={tbl.id}>
                    {tbl.code} ({tbl.seats}p)
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              placeholder="Note"
              value={createForm.note}
              onChange={(e) => setCreateForm((f) => ({ ...f, note: e.target.value }))}
              className="w-full px-3 py-2 bg-paper border border-line text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setCreateOpen(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {t('common:actions.save')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
