import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Edit3,
  ExternalLink,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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

export interface AdminTableDto {
  id: string;
  code: string;
  name: string;
  seats: number;
  area: string | null;
  qrToken: string;
  isActive: boolean;
  qrUrl: string;
  qrDataUrl?: string;
  activeOrderCount: number;
}

export function AdminTablesPage() {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTableDto | null>(null);
  const [form, setForm] = useState({ code: '', name: '', seats: 4, area: 'Trong nhà', isActive: true });
  const [saving, setSaving] = useState(false);
  const [regenTarget, setRegenTarget] = useState<AdminTableDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminTableDto | null>(null);
  const [qrVersion, setQrVersion] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tables'],
    queryFn: () => apiFetch<{ tables: AdminTableDto[] }>('/api/admin/tables'),
  });

  const tables = data?.tables ?? [];

  const openModal = (tbl?: AdminTableDto) => {
    setEditing(tbl ?? null);
    setForm(
      tbl
        ? {
            code: tbl.code,
            name: tbl.name,
            seats: tbl.seats,
            area: tbl.area ?? '',
            isActive: tbl.isActive,
          }
        : { code: '', name: '', seats: 4, area: 'Trong nhà', isActive: true },
    );
    setModalOpen(true);
  };

  const saveTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        seats: Number(form.seats),
        area: form.area.trim() || null,
        isActive: form.isActive,
      };
      if (editing) {
        await apiFetch(`/api/admin/tables/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/tables', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-tables'] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const regenerateQr = async () => {
    if (!regenTarget) return;
    try {
      await apiFetch(`/api/admin/tables/${regenTarget.id}/regenerate-qr`, { method: 'POST' });
      setQrVersion((v) => v + 1);
      setRegenTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-tables'] });
      pushToast({ message: t('admin:tables.regenerateQr'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  const deleteTable = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/admin/tables/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-tables'] });
      pushToast({ message: t('common:actions.delete'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <EditorialIndex label={t('admin:tables.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:tables.title')}</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/tables/print" className={buttonClasses('secondary', 'sm')}>
            <Printer size={14} strokeWidth={1.25} />
            <span>{t('admin:tables.printAllQr')}</span>
          </Link>
          <Button variant="primary" size="sm" onClick={() => openModal()}>
            <Plus size={14} strokeWidth={1.5} />
            <span>{t('admin:tables.addTable')}</span>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {tables.map((tbl) => (
            <article
              key={tbl.id}
              className="border border-line bg-surface p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex gap-4">
                <div className="w-24 h-24 border border-line bg-paper p-1 shrink-0">
                  <img
                    src={
                      tbl.qrDataUrl ??
                      `/api/admin/tables/${tbl.id}/qr.png?v=${qrVersion}-${tbl.qrToken.slice(-4)}`
                    }
                    alt={`QR ${tbl.code}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl text-ink leading-tight">{tbl.name}</h2>
                      <p className="font-mono text-xs text-ink-muted">
                        {tbl.code} · {t('admin:tables.seats', { count: tbl.seats })}
                      </p>
                    </div>
                    <div className="flex gap-0.5">
                      <button
                        type="button"
                        aria-label="Edit table"
                        onClick={() => openModal(tbl)}
                        className="p-1.5 text-ink-muted hover:text-accent"
                      >
                        <Edit3 size={14} strokeWidth={1.25} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete table"
                        onClick={() => setDeleteTarget(tbl)}
                        className="p-1.5 text-ink-muted hover:text-danger"
                      >
                        <Trash2 size={14} strokeWidth={1.25} />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tbl.area && <Badge>{tbl.area}</Badge>}
                    {tbl.activeOrderCount > 0 && (
                      <Badge tone="accent">
                        {t('admin:tables.activeOrders', { count: tbl.activeOrderCount })}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-line pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                <Link
                  to={`/t/${tbl.qrToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-accent hover:underline"
                >
                  <ExternalLink size={12} strokeWidth={1.25} />
                  <span>/t/{tbl.qrToken.slice(0, 12)}…</span>
                </Link>

                <div className="flex items-center gap-2">
                  <a
                    href={`/api/admin/tables/${tbl.id}/qr.png`}
                    download={`komorebi-${tbl.code}-qr.png`}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-line hover:border-ink"
                  >
                    <Download size={12} strokeWidth={1.25} />
                    <span>{t('admin:tables.downloadQr')}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setRegenTarget(tbl)}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-line hover:border-accent"
                  >
                    <RefreshCw size={12} strokeWidth={1.25} />
                    <span>{t('admin:tables.regenerateQr')}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Add / Edit Table */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editing ? `Edit ${editing.code}` : t('admin:tables.addTable')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={saveTable}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl">
              {editing ? `Edit ${editing.code}` : t('admin:tables.addTable')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[11px] text-ink-muted mb-1">Code</label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="T13"
                  className="w-full px-3 py-2 bg-paper border border-line font-mono text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-ink-muted mb-1">Seats</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={20}
                  value={form.seats}
                  onChange={(e) => setForm((f) => ({ ...f, seats: Number(e.target.value) }))}
                  className="w-full px-3 py-2 bg-paper border border-line font-mono text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-muted mb-1">Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Bàn 13"
                className="w-full px-3 py-2 bg-paper border border-line text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] text-ink-muted mb-1">Area</label>
              <input
                type="text"
                value={form.area}
                onChange={(e) => setForm((f) => ({ ...f, area: e.target.value }))}
                placeholder="Trong nhà / Ban công / Quầy bar"
                className="w-full px-3 py-2 bg-paper border border-line text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setModalOpen(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {t('common:actions.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(regenTarget)}
        title={t('admin:tables.regenerateQr')}
        description={t('admin:tables.regenerateQrConfirm', { name: regenTarget?.name ?? '' })}
        confirmLabel={t('admin:tables.regenerateQr')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => void regenerateQr()}
        onCancel={() => setRegenTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.name ?? ''}
        description={t('admin:menu.deleteConfirm')}
        confirmLabel={t('common:actions.confirm')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => void deleteTable()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
