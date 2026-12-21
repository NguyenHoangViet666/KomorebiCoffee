import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarClock,
  Coffee,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  QrCode,
  ReceiptText,
  Settings,
  Ticket,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch, fetchCurrentUser } from '@/lib/api';
import { resetSocketConnection } from '@/lib/socket';
import { useUIStore } from '@/stores/uiStore';
import { Badge, Skeleton } from '@/components/ui/EditorialPrimitives';

export function AdminLayout({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const { t, i18n } = useTranslation(['admin', 'common']);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const adminSoundEnabled = useUIStore((s) => s.adminSoundEnabled);
  const toggleAdminSound = useUIStore((s) => s.toggleAdminSound);

  const { data, isLoading } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 30_000,
  });

  const user = data?.user;

  useEffect(() => {
    if (isLoading) return;
    if (!user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (adminOnly && user.role !== 'ADMIN') {
      navigate('/admin', { replace: true });
    }
  }, [isLoading, user, adminOnly, navigate]);

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    resetSocketConnection();
    queryClient.setQueryData(['auth-me'], { user: null });
    queryClient.removeQueries({ queryKey: ['me-orders'] });
    queryClient.removeQueries({ queryKey: ['me-reservations'] });
    navigate('/admin/login', { replace: true });
  };

  const navItems = [
    { to: '/admin', label: t('admin:nav.dashboard'), icon: LayoutDashboard, end: true, adminOnly: false },
    { to: '/admin/orders', label: t('admin:nav.orders'), icon: ReceiptText, adminOnly: false },
    { to: '/admin/menu', label: t('admin:nav.menu'), icon: Coffee, adminOnly: false },
    { to: '/admin/tables', label: t('admin:nav.tables'), icon: QrCode, adminOnly: false },
    { to: '/admin/reservations', label: t('admin:nav.reservations'), icon: CalendarClock, adminOnly: false },
    { to: '/admin/stats', label: t('admin:nav.stats'), icon: BarChart3, adminOnly: true },
    { to: '/admin/vouchers', label: t('admin:nav.vouchers'), icon: Ticket, adminOnly: true },
    { to: '/admin/staff', label: t('admin:nav.staff'), icon: Users, adminOnly: true },
    { to: '/admin/settings', label: t('admin:nav.settings'), icon: Settings, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || user?.role === 'ADMIN');

  if (isLoading || !user || (user.role !== 'STAFF' && user.role !== 'ADMIN')) {
    return (
      <div className="min-h-screen bg-paper p-8 flex items-center justify-center">
        <Skeleton className="w-64 h-12" />
      </div>
    );
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface border-r border-line">
      <div className="px-6 py-5 border-b border-line flex items-center justify-between">
        <div>
          <Link to="/admin" className="font-display text-2xl text-ink block leading-none">
            Komorebi
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
            {t('admin:brand')}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label={t('common:actions.close')}
          className="lg:hidden p-2 text-ink-muted hover:text-ink"
        >
          <X size={18} strokeWidth={1.25} />
        </button>
      </div>

      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 min-h-[42px] text-sm transition-colors duration-200 border-l-2 ${
                  isActive
                    ? 'border-accent bg-accent-soft text-accent font-medium'
                    : 'border-transparent text-ink-muted hover:text-ink hover:bg-paper'
                }`
              }
            >
              <Icon size={16} strokeWidth={1.25} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-line space-y-3 bg-paper">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-ink truncate">{user.name}</p>
            <p className="font-mono text-[10px] text-ink-muted truncate">{user.email}</p>
          </div>
          <Badge tone={user.role === 'ADMIN' ? 'accent' : 'neutral'}>{user.role}</Badge>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void i18n.changeLanguage(i18n.language === 'vi' ? 'en' : 'vi')}
            className="flex-1 py-1.5 px-2 border border-line bg-surface font-mono text-[11px] uppercase tracking-[0.14em] hover:border-ink"
          >
            {i18n.language === 'vi' ? 'VI → EN' : 'EN → VI'}
          </button>
          <button
            type="button"
            onClick={toggleAdminSound}
            aria-label="Toggle order alert sound"
            title={adminSoundEnabled ? t('admin:orders.soundOn') : t('admin:orders.soundOff')}
            className="p-2 border border-line bg-surface hover:border-ink"
          >
            {adminSoundEnabled ? (
              <Volume2 size={14} strokeWidth={1.25} className="text-accent" />
            ) : (
              <VolumeX size={14} strokeWidth={1.25} className="text-ink-muted" />
            )}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-line text-xs font-mono">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-ink-muted hover:text-ink"
          >
            <ExternalLink size={12} strokeWidth={1.25} />
            <span>{t('admin:nav.storefront')}</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1 text-danger hover:underline"
          >
            <LogOut size={12} strokeWidth={1.25} />
            <span>{t('admin:nav.logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('admin:brand')}
          className="lg:hidden fixed inset-0 z-[90] bg-ink/40 flex no-print"
          onClick={() => setDrawerOpen(false)}
        >
          <div className="w-72 max-w-[85vw] h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden h-14 px-4 border-b border-line bg-surface flex items-center justify-between no-print">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="w-10 h-10 flex items-center justify-center text-ink"
          >
            <MenuIcon size={20} strokeWidth={1.25} />
          </button>
          <span className="font-display text-lg text-ink">{t('admin:brand')}</span>
          <Badge tone={user.role === 'ADMIN' ? 'accent' : 'neutral'}>{user.role}</Badge>
        </header>

        <main className="flex-1 p-5 md:p-8 lg:p-10 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
