import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { normalizeLocale } from '@komorebi/shared';
import { ApiError, apiFetch, type AuthUserDto } from '@/lib/api';
import { Button, EditorialIndex } from '@/components/ui/EditorialPrimitives';

export function AccountRegisterPage() {
  const { t, i18n } = useTranslation(['account', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: AuthUserDto }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
          locale,
        }),
      });
      queryClient.setQueryData(['auth-me'], res);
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
          <h1 className="pt-2 font-display text-4xl text-ink">{t('account:registerTitle')}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.name')} *
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.email')} *
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.phone')}
            </label>
            <input
              id="reg-phone"
              type="tel"
              placeholder="0912 345 678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="block font-mono text-xs text-ink-muted mb-1.5">
              {t('account:fields.password')} (≥ 8) *
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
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
            {t('account:registerTitle')}
          </Button>
        </form>

        <p className="pt-4 border-t border-line text-sm text-ink-muted">
          {t('account:hasAccount')}{' '}
          <Link to="/account/login" className="editorial-link text-accent font-medium">
            {t('account:loginTitle')}
          </Link>
        </p>
      </div>
    </div>
  );
}
