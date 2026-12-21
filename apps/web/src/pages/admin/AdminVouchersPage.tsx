import { useState } from 'react';
import { Plus, Ticket, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatShopDateTime, formatVnd, normalizeLocale } from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';

interface VoucherDto {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENT' | 'FIXED';
  discountValue: number;
  minSubtotal: number;
  maxDiscount: number | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

export function AdminVouchersPage() {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VoucherDto | null>(null);
  const [form, setForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENT' as 'PERCENT' | 'FIXED',
    discountValue: 10,
    minSubtotal: 80000,
    maxDiscount: 30000,
    maxUses: 200,
    expiresDate: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-vouchers'],
    queryFn: () => apiFetch<{ vouchers: VoucherDto[] }>('/api/admin/vouchers'),
  });

  const vouchers = data?.vouchers ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/vouchers', {
        method: 'POST',
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          description: form.description.trim(),
          discountType: form.discountType,
          discountValue: Number(form.discountValue),
          minSubtotal: Number(form.minSubtotal) || 0,
          maxDiscount:
            form.discountType === 'PERCENT' && Number(form.maxDiscount) > 0
              ? Number(form.maxDiscount)
              : null,
          maxUses: Number(form.maxUses) > 0 ? Number(form.maxUses) : null,
          expiresAt: form.expiresDate ? new Date(`${form.expiresDate}T23:59:59+07:00`).toISOString() : null,
          isActive: true,
        }),
      });
      setCreateOpen(false);
      setForm({
        code: '',
        description: '',
        discountType: 'PERCENT',
        discountValue: 10,
        minSubtotal: 80000,
        maxDiscount: 30000,
        maxUses: 200,
        expiresDate: '',
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-vouchers'] });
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

  const toggleActive = async (v: VoucherDto) => {
    try {
      await apiFetch(`/api/admin/vouchers/${v.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !v.isActive }),
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-vouchers'] });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/api/admin/vouchers/${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-vouchers'] });
      pushToast({ message: t('common:actions.delete'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <EditorialIndex label={t('admin:vouchers.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:vouchers.title')}</h1>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={14} strokeWidth={1.5} />
          <span>{t('admin:vouchers.addVoucher')}</span>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="border border-line bg-surface overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                <th className="py-3 px-4">{t('admin:vouchers.code')}</th>
                <th className="py-3 px-4">{t('admin:vouchers.value')}</th>
                <th className="py-3 px-4">{t('admin:vouchers.minSubtotal')}</th>
                <th className="py-3 px-4">{t('admin:common.uses')}</th>
                <th className="py-3 px-4">{t('admin:vouchers.expiresAt')}</th>
                <th className="py-3 px-4">{t('admin:common.status')}</th>
                <th className="py-3 px-4 text-right">{t('admin:common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vouchers.map((v) => (
                <tr key={v.id}>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <Ticket size={14} strokeWidth={1.25} className="text-accent shrink-0" />
                      <div>
                        <p className="font-mono font-medium text-ink tracking-[0.12em]">{v.code}</p>
                        {v.description && (
                          <p className="text-xs text-ink-muted mt-0.5">{v.description}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                    {v.discountType === 'PERCENT'
                      ? `${v.discountValue}%${v.maxDiscount ? ` (max ${formatVnd(v.maxDiscount, locale)})` : ''}`
                      : formatVnd(v.discountValue, locale)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-ink-muted">
                    {formatVnd(v.minSubtotal, locale)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                    {v.usedCount} / {v.maxUses ?? '∞'}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-ink-muted">
                    {v.expiresAt ? formatShopDateTime(v.expiresAt, locale, { dateStyle: 'short' }) : '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => void toggleActive(v)}
                      className="cursor-pointer"
                    >
                      <Badge tone={v.isActive ? 'accent' : 'neutral'} className="whitespace-nowrap">
                        {v.isActive ? t('admin:vouchers.active') : t('admin:vouchers.inactive')}
                      </Badge>
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      aria-label="Delete voucher"
                      onClick={() => setDeleteTarget(v)}
                      className="p-2 text-ink-muted hover:text-danger"
                    >
                      <Trash2 size={14} strokeWidth={1.25} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('admin:vouchers.addVoucher')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl text-ink">{t('admin:vouchers.addVoucher')}</h2>
            <div>
              <label className="block font-mono text-xs text-ink-muted mb-1">
                {t('admin:vouchers.code')} *
              </label>
              <input
                type="text"
                required
                placeholder="SPRING15"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label className="block font-mono text-xs text-ink-muted mb-1">
                {t('admin:vouchers.description')}
              </label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full px-3 py-2.5 bg-paper border border-line text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-xs text-ink-muted mb-1">
                  {t('admin:vouchers.type')}
                </label>
                <select
                  value={form.discountType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, discountType: e.target.value as 'PERCENT' | 'FIXED' }))
                  }
                  className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-xs"
                >
                  <option value="PERCENT">PERCENT (%)</option>
                  <option value="FIXED">FIXED (VND)</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-xs text-ink-muted mb-1">
                  {t('admin:vouchers.value')} *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={form.discountType === 'PERCENT' ? 100 : 10000000}
                  value={form.discountValue}
                  onChange={(e) => setForm((f) => ({ ...f, discountValue: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-xs text-ink-muted mb-1">
                  {t('admin:vouchers.minSubtotal')}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={form.minSubtotal}
                  onChange={(e) => setForm((f) => ({ ...f, minSubtotal: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-sm"
                />
              </div>
              {form.discountType === 'PERCENT' && (
                <div>
                  <label className="block font-mono text-xs text-ink-muted mb-1">
                    {t('admin:vouchers.maxDiscount')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={form.maxDiscount}
                    onChange={(e) => setForm((f) => ({ ...f, maxDiscount: Number(e.target.value) }))}
                    className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-sm"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-xs text-ink-muted mb-1">
                  {t('admin:vouchers.maxUses')}
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.maxUses}
                  onChange={(e) => setForm((f) => ({ ...f, maxUses: Number(e.target.value) }))}
                  className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-xs text-ink-muted mb-1">
                  {t('admin:vouchers.expiresAt')}
                </label>
                <input
                  type="date"
                  value={form.expiresDate}
                  onChange={(e) => setForm((f) => ({ ...f, expiresDate: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-xs"
                />
              </div>
            </div>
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.code ?? ''}
        description={t('admin:vouchers.deleteConfirm')}
        confirmLabel={t('common:actions.delete')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
