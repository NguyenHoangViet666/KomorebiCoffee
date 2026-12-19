import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ShopSettings } from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import { Button, EditorialIndex, Skeleton } from '@/components/ui/EditorialPrimitives';

const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export function AdminSettingsPage() {
  const { t } = useTranslation(['admin', 'common']);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [form, setForm] = useState<ShopSettings | null>(null);
  const [saving, setSaving] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiFetch<{ settings: ShopSettings }>('/api/admin/settings'),
  });

  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
    }
  }, [data]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ settings: ShopSettings }>('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setForm(res.settings);
      void queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      void queryClient.invalidateQueries({ queryKey: ['public-settings'] });
      pushToast({ message: t('admin:settings.saved'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !form) {
    return <Skeleton className="h-96" />;
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div className="border-b border-line pb-5">
        <EditorialIndex label={t('admin:settings.eyebrow')} />
        <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:settings.title')}</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        <section className="border border-line bg-surface p-6 space-y-4">
          <h2 className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
            01 · Identity &amp; Contact
          </h2>
          <div>
            <label className="block font-mono text-xs text-ink-muted mb-1">Shop Name</label>
            <input
              type="text"
              required
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-paper border border-line text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs text-ink-muted mb-1">Address</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-paper border border-line text-sm"
            />
          </div>
          <div>
            <label className="block font-mono text-xs text-ink-muted mb-1">Phone</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-paper border border-line font-mono text-sm"
            />
          </div>
        </section>

        <section className="border border-line bg-surface p-6 space-y-4">
          <h2 className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
            02 · Opening Hours (Asia/Ho_Chi_Minh)
          </h2>
          <div className="divide-y divide-line">
            {DAYS.map((day) => {
              const h = form.openingHours[day];
              return (
                <div key={day} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="w-28 text-sm text-ink">{t(`common:days.${day}`)}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      disabled={h.closed}
                      value={h.open}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          openingHours: {
                            ...form.openingHours,
                            [day]: { ...h, open: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 bg-paper border border-line font-mono text-xs disabled:opacity-40"
                    />
                    <span className="text-ink-muted">—</span>
                    <input
                      type="time"
                      disabled={h.closed}
                      value={h.close}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          openingHours: {
                            ...form.openingHours,
                            [day]: { ...h, close: e.target.value },
                          },
                        })
                      }
                      className="px-2.5 py-1.5 bg-paper border border-line font-mono text-xs disabled:opacity-40"
                    />
                    <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-ink-muted">
                      <input
                        type="checkbox"
                        checked={h.closed}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            openingHours: {
                              ...form.openingHours,
                              [day]: { ...h, closed: e.target.checked },
                            },
                          })
                        }
                      />
                      <span>{t('common:status.closed')}</span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border border-line bg-surface p-6 space-y-4">
          <h2 className="font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
            03 · Delivery &amp; Dev Override
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-xs text-ink-muted mb-1">
                Delivery Fee (VND)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.deliveryFee}
                onChange={(e) => setForm({ ...form, deliveryFee: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 bg-paper border border-line font-mono text-sm"
              />
            </div>
            <div>
              <label className="block font-mono text-xs text-ink-muted mb-1">
                Free Delivery Threshold (VND)
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={form.freeDeliveryThreshold}
                onChange={(e) =>
                  setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 bg-paper border border-line font-mono text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 p-4 border border-accent/40 bg-accent-soft/60 cursor-pointer">
            <input
              type="checkbox"
              checked={form.forceOpen}
              onChange={(e) => setForm({ ...form, forceOpen: e.target.checked })}
            />
            <span className="text-sm text-ink">{t('admin:settings.forceOpen')}</span>
          </label>
        </section>

        <Button type="submit" variant="primary" size="lg" loading={saving}>
          {t('common:actions.save')}
        </Button>
      </form>
    </div>
  );
}
