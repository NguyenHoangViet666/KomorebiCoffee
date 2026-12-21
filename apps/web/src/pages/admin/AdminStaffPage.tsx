import { useState } from 'react';
import { Lock, Plus, Shield, Unlock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch, fetchCurrentUser, type AuthUserDto } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';

export function AdminStaffPage() {
  const { t } = useTranslation(['admin', 'account', 'common']);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'STAFF' as 'STAFF' | 'ADMIN',
  });
  const [saving, setSaving] = useState(false);
  const [lockTarget, setLockTarget] = useState<AuthUserDto | null>(null);

  const { data: meData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => apiFetch<{ staff: AuthUserDto[] }>('/api/admin/staff'),
  });

  const staffList = data?.staff ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
          role: form.role,
        }),
      });
      setCreateOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', role: 'STAFF' });
      void queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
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

  const patchStaff = async (id: string, body: { role?: 'STAFF' | 'ADMIN'; isActive?: boolean }) => {
    try {
      await apiFetch(`/api/admin/staff/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-staff'] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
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
          <EditorialIndex label={t('admin:staff.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:staff.title')}</h1>
        </div>
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={14} strokeWidth={1.5} />
          <span>{t('admin:staff.addStaff')}</span>
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="border border-line bg-surface overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {staffList.map((member) => {
                const isSelf = member.id === meData?.user?.id;
                return (
                  <tr key={member.id}>
                    <td className="py-3.5 px-4 font-medium text-ink">{member.name}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-ink-muted">{member.email}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone={member.role === 'ADMIN' ? 'accent' : 'neutral'}>
                        {member.role}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge tone={member.isActive ? 'accent' : 'danger'}>
                        {member.isActive ? t('admin:staff.active') : t('admin:staff.locked')}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void patchStaff(member.id, {
                                  role: member.role === 'ADMIN' ? 'STAFF' : 'ADMIN',
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-line font-mono text-[11px] hover:border-ink"
                            >
                              <Shield size={12} strokeWidth={1.25} />
                              <span>{member.role === 'ADMIN' ? '→ STAFF' : '→ ADMIN'}</span>
                            </button>

                            {member.isActive ? (
                              <button
                                type="button"
                                onClick={() => setLockTarget(member)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-danger/40 text-danger font-mono text-[11px] hover:bg-danger/5"
                              >
                                <Lock size={12} strokeWidth={1.25} />
                                <span>Lock</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void patchStaff(member.id, { isActive: true })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-accent text-accent font-mono text-[11px] hover:bg-accent-soft"
                              >
                                <Unlock size={12} strokeWidth={1.25} />
                                <span>Unlock</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('admin:staff.addStaff')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl">{t('admin:staff.addStaff')}</h2>
            <input
              type="text"
              required
              placeholder={t('account:fields.name')}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 bg-paper border border-line text-sm"
            />
            <input
              type="email"
              required
              placeholder={t('account:fields.email')}
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2.5 bg-paper border border-line text-sm"
            />
            <input
              type="tel"
              placeholder={t('account:fields.phone')}
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full px-3 py-2.5 bg-paper border border-line text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder={`${t('account:fields.password')} (≥ 8)`}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="w-full px-3 py-2.5 bg-paper border border-line text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as 'STAFF' | 'ADMIN' }))}
              className="w-full px-3 py-2.5 bg-paper border border-line font-mono text-xs"
            >
              <option value="STAFF">STAFF</option>
              <option value="ADMIN">ADMIN</option>
            </select>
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
        open={Boolean(lockTarget)}
        title={lockTarget?.name ?? ''}
        description={t('admin:staff.lockConfirm')}
        confirmLabel={t('common:actions.confirm')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => {
          if (lockTarget) {
            void patchStaff(lockTarget.id, { isActive: false });
            setLockTarget(null);
          }
        }}
        onCancel={() => setLockTarget(null)}
      />
    </div>
  );
}
