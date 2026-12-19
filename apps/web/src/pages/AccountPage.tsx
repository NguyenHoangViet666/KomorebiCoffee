import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatShopDateTime,
  formatVnd,
  LOCALE_LABELS,
  normalizeLocale,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@komorebi/shared';
import { ApiError, apiFetch, fetchCurrentUser, type AuthUserDto } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import type { TrackedOrderDto } from '@/pages/OrderTrackingPage';
import type { ReservationDto } from '@/pages/ReservationConfirmPage';
import {
  Badge,
  Button,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';
import { EmptyState } from '@/components/ui/EditorialIllustrations';

export function AccountPage() {
  const { t, i18n } = useTranslation(['account', 'checkout', 'reservation', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState<'profile' | 'orders' | 'reservations'>('profile');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [savedAddress, setSavedAddress] = useState('');
  const [prefLocale, setPrefLocale] = useState<SupportedLocale>('vi');
  const [saving, setSaving] = useState(false);

  const { data: authData, isLoading: authLoading } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
  });

  const user = authData?.user;

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/account/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone ?? '');
    setSavedAddress(user.savedAddress ?? '');
    setPrefLocale(normalizeLocale(user.locale));
  }, [user]);

  const { data: ordersData } = useQuery({
    queryKey: ['me-orders'],
    queryFn: () => apiFetch<{ orders: TrackedOrderDto[] }>('/api/me/orders'),
    enabled: Boolean(user),
  });

  const { data: rsvData } = useQuery({
    queryKey: ['me-reservations'],
    queryFn: () => apiFetch<{ reservations: ReservationDto[] }>('/api/me/reservations'),
    enabled: Boolean(user),
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ user: AuthUserDto }>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          savedAddress: savedAddress.trim() || null,
          locale: prefLocale,
        }),
      });
      queryClient.setQueryData(['auth-me'], res);
      await i18n.changeLanguage(prefLocale);
      pushToast({ message: t('account:profileSaved'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    queryClient.setQueryData(['auth-me'], { user: null });
    navigate('/', { replace: true });
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-5 py-16 space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const orders = ordersData?.orders ?? [];
  const reservations = rsvData?.reservations ?? [];

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-10 py-12 md:py-16 space-y-8">
      <EditorialIndex label={t('account:eyebrow')} />

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-h1 text-ink">{user.name}</h1>
          <p className="font-mono text-xs text-ink-muted mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {(user.role === 'ADMIN' || user.role === 'STAFF') && (
            <Link to="/admin">
              <Button variant="secondary" size="sm">
                {t('common:nav.admin')}
              </Button>
            </Link>
          )}
          <Button variant="ghost" size="sm" onClick={() => void handleLogout()}>
            <LogOut size={14} strokeWidth={1.25} />
            <span>{t('account:logout')}</span>
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-line overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'profile', label: t('account:tabs.profile') },
            { id: 'orders', label: `${t('account:tabs.orders')} (${orders.length})` },
            { id: 'reservations', label: `${t('account:tabs.reservations')} (${reservations.length})` },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] border-b-2 whitespace-nowrap ${
              tab === tb.id
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {/* TAB 1: PROFILE */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl border border-line bg-surface p-6 md:p-8 space-y-5"
        >
          <div>
            <label htmlFor="prof-name" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.name')}
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-phone" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.phone')}
            </label>
            <input
              id="prof-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-addr" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.savedAddress')}
            </label>
            <input
              id="prof-addr"
              type="text"
              value={savedAddress}
              onChange={(e) => setSavedAddress(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prof-loc" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.locale')}
            </label>
            <select
              id="prof-loc"
              value={prefLocale}
              onChange={(e) => setPrefLocale(e.target.value as SupportedLocale)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                  {LOCALE_LABELS[loc]}
                </option>
              ))}
            </select>
          </div>

          <Button type="submit" variant="primary" loading={saving}>
            {t('common:actions.save')}
          </Button>
        </form>
      )}

      {/* TAB 2: ORDER HISTORY */}
      {tab === 'orders' &&
        (orders.length === 0 ? (
          <EmptyState
            title={t('account:noOrders')}
            description={t('cart:emptyDesc', { defaultValue: '' })}
            action={
              <Link to="/menu">
                <Button variant="primary">{t('common:nav.menu')}</Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-line border border-line bg-surface">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-paper/60"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-ink">{ord.code}</span>
                    <Badge tone={ord.status === 'CANCELLED' ? 'danger' : 'accent'}>
                      {t(`checkout:status.${ord.status}`)}
                    </Badge>
                    <Badge>{t(`checkout:orderType.${ord.type}`)}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {ord.items.map((i) => `${i.quantity}× ${i.nameSnapshot}`).join(' · ')}
                  </p>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {formatShopDateTime(ord.createdAt, locale)}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-sm text-ink tabular-nums">
                    {formatVnd(ord.total, locale)}
                  </span>
                  <Link
                    to={`/orders/track/${ord.trackingToken}`}
                    className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-[0.14em] text-accent hover:underline"
                  >
                    <span>{t('account:trackOrder')}</span>
                    <ArrowUpRight size={14} strokeWidth={1.25} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* TAB 3: RESERVATION HISTORY */}
      {tab === 'reservations' &&
        (reservations.length === 0 ? (
          <EmptyState
            title={t('account:noReservations')}
            description={t('reservation:subtitle')}
            illustration="leaf"
            action={
              <Link to="/reservations">
                <Button variant="primary">{t('common:nav.reservations')}</Button>
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-line border border-line bg-surface">
            {reservations.map((r) => (
              <div
                key={r.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-paper/60"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-ink">{r.code}</span>
                    <Badge tone={r.status === 'CANCELLED' ? 'danger' : 'accent'}>
                      {t(`reservation:status.${r.status}`)}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-ink-muted">
                    {formatShopDateTime(r.startAt, locale)} ·{' '}
                    {t('reservation:fields.guestsUnit', { count: r.partySize })}
                    {r.table ? ` · ${r.table.name}` : ''}
                  </p>
                </div>
                <Link
                  to={`/reservations/${r.code}?token=${encodeURIComponent(r.cancelToken)}`}
                  className="inline-flex items-center gap-1 font-mono text-xs uppercase tracking-[0.14em] text-accent hover:underline"
                >
                  <span>{r.code}</span>
                  <ArrowUpRight size={14} strokeWidth={1.25} />
                </Link>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
