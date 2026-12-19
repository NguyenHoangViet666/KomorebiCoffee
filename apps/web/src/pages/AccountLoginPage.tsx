import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, apiFetch, type AuthUserDto } from '@/lib/api';
import { Button, EditorialIndex } from '@/components/ui/EditorialPrimitives';

export function AccountLoginPage() {
  const { t, i18n } = useTranslation(['account', 'common']);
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
      queryClient.setQueryData(['auth-me'], res);
      if (res.user.locale) {
        void i18n.changeLanguage(res.user.locale);
      }
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common:errors.genericDesc'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16 md:py-24">
      <div className="border border-line bg-surface p-7 md:p-10 space-y-6">
        <div className="space-y-2">
          <EditorialIndex label={t('account:eyebrow')} />
          <h1 className="pt-2 font-display text-4xl text-ink">{t('account:loginTitle')}</h1>
          <p className="text-xs text-ink-muted">{t('account:guestCheckoutHint')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="acc-email" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.email')}
            </label>
            <input
              id="acc-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="acc-password" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.password')}
            </label>
            <input
              id="acc-password"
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
            {t('account:loginTitle')}
          </Button>
        </form>

        <p className="pt-4 border-t border-line text-sm text-ink-muted">
          {t('account:noAccount')}{' '}
          <Link to="/account/register" className="editorial-link text-accent font-medium">
            {t('account:registerTitle')}
          </Link>
        </p>
      </div>
    </div>
  );
}
