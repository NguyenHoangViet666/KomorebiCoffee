import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch, type AuthUserDto } from '@/lib/api';
import { resetSocketConnection } from '@/lib/socket';
import { Button, EditorialIndex } from '@/components/ui/EditorialPrimitives';

export function AdminLoginPage() {
  const { t } = useTranslation(['admin', 'account', 'common']);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUserDto }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (res.user.role !== 'ADMIN' && res.user.role !== 'STAFF') {
        await apiFetch('/api/auth/logout', { method: 'POST' });
        setError(t('admin:login.notStaff'));
        return;
      }

      // Re-open socket handshake now that httpOnly admin session cookie is set
      resetSocketConnection();
      queryClient.setQueryData(['auth-me'], res);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common:errors.genericDesc'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-5">
      <div className="w-full max-w-md border border-line bg-surface p-8 md:p-10 space-y-7">
        <div className="space-y-2">
          <EditorialIndex label={t('admin:login.eyebrow')} />
          <h1 className="pt-2 font-display text-4xl text-ink">{t('admin:login.title')}</h1>
          <p className="text-sm text-ink-muted">{t('admin:login.subtitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.email')}
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@komorebi.local"
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-xs text-ink-muted mb-1.5"
            >
              {t('account:fields.password')}
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="font-mono text-xs text-danger">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" loading={loading} className="w-full">
            {t('admin:login.submit')}
          </Button>
        </form>

        <div className="pt-4 border-t border-line flex items-center justify-between font-mono text-xs text-ink-muted">
          <Link to="/" className="editorial-link hover:text-ink">
            ← {t('admin:nav.storefront')}
          </Link>
          <span aria-hidden="true">木漏れ日</span>
        </div>
      </div>
    </div>
  );
}
