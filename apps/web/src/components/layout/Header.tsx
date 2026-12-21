import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { Menu as MenuIcon, ShoppingBag, User, Volume2, VolumeX, UtensilsCrossed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { fetchCurrentUser, fetchPublicSettings } from '@/lib/api';
import { selectCartCount, useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { playMenuChimeSound } from '@/lib/sound';
import { MOTION } from '@/lib/motion';
import { RollingNumber } from '@/components/ui/EditorialPrimitives';
import { LanguageSwitcher } from './LanguageSwitcher';

export function Header() {
  const { t } = useTranslation('common');
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  const lastScrollY = useRef(0);

  const cartCount = useCartStore(selectCartCount);
  const dineInTable = useCartStore((s) => s.dineInTable);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const toggleSound = useUIStore((s) => s.toggleSound);
  const setCartDrawerOpen = useUIStore((s) => s.setCartDrawerOpen);
  const setFullscreenMenuOpen = useUIStore((s) => s.setFullscreenMenuOpen);
  const cartBumpTick = useUIStore((s) => s.cartBumpTick);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 64) {
        setHidden(false);
      } else if (y > lastScrollY.current + 12) {
        setHidden(true);
      } else if (y < lastScrollY.current - 8) {
        setHidden(false);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const openMenu = () => {
    playMenuChimeSound(soundEnabled);
    setFullscreenMenuOpen(true);
  };

  return (
    <header
      style={{ transitionTimingFunction: MOTION.ease.expoCss }}
      className={`fixed top-0 inset-x-0 z-40 bg-paper/92 backdrop-blur-md border-b border-line transition-transform duration-500 ${
        hidden ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
        {/* Left: Wordmark + status / dine-in indicator */}
        <div className="flex items-center gap-4 shrink-0">
          <Link
            to="/"
            className="font-display text-xl md:text-2xl tracking-[-0.02em] text-ink hover:text-accent transition-colors shrink-0"
          >
            Komorebi
          </Link>

          {dineInTable ? (
            <Link
              to={`/t/${dineInTable.qrToken}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-accent-soft border border-accent/40 text-accent font-mono text-[11px] uppercase tracking-[0.14em] truncate max-w-[160px]"
            >
              <UtensilsCrossed size={12} strokeWidth={1.25} />
              <span>{dineInTable.name}</span>
            </Link>
          ) : (
            settings && (
              <span className="hidden sm:inline-flex lg:hidden xl:inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full ${
                    settings.isOpen ? 'bg-accent' : 'bg-danger'
                  }`}
                />
                {settings.isOpen ? t('status.open') : t('status.closed')}
              </span>
            )
          )}
        </div>

        {/* Center: Primary desktop navigation (shown at lg >= 1024px so 768px tablet stays spacious) */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 xl:gap-8 shrink-0">
          {[
            { to: '/', label: t('nav.home'), end: true },
            { to: '/menu', label: t('nav.menu') },
            { to: '/reservations', label: t('nav.reservations') },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `editorial-link whitespace-nowrap shrink-0 font-mono text-xs uppercase tracking-[0.18em] py-1 transition-colors ${
                  isActive ? 'text-accent' : 'text-ink hover:text-accent'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Language, Sound, Account, Cart, Fullscreen Menu */}
        <div className="flex items-center gap-1 md:gap-2 shrink-0">
          <LanguageSwitcher compact isAuthenticated={Boolean(authData?.user)} />

          <button
            type="button"
            onClick={toggleSound}
            aria-label={t('sound.toggle')}
            aria-pressed={soundEnabled}
            title={soundEnabled ? t('sound.on') : t('sound.off')}
            className="hidden sm:inline-flex items-center justify-center w-11 h-11 text-ink-muted hover:text-ink transition-colors"
          >
            {soundEnabled ? (
              <Volume2 size={17} strokeWidth={1.25} className="text-accent" />
            ) : (
              <VolumeX size={17} strokeWidth={1.25} />
            )}
          </button>

          <Link
            to={authData?.user ? '/account' : '/account/login'}
            aria-label={t('nav.account')}
            className={`hidden md:inline-flex items-center justify-center w-11 h-11 transition-colors ${
              pathname.startsWith('/account') ? 'text-accent' : 'text-ink hover:text-accent'
            }`}
          >
            <User size={18} strokeWidth={1.25} />
          </Link>

          {/* Desktop Cart Drawer Trigger */}
          <motion.button
            key={cartBumpTick}
            initial={cartBumpTick > 0 ? { scale: 1.18 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.35, ease: MOTION.ease.expo }}
            type="button"
            data-cart-target="desktop"
            onClick={() => setCartDrawerOpen(true)}
            aria-label={t('nav.cart')}
            className="hidden md:inline-flex items-center gap-2 px-3 min-h-[44px] border border-line hover:border-ink text-ink transition-colors"
          >
            <ShoppingBag size={16} strokeWidth={1.25} />
            <RollingNumber value={cartCount} className="font-mono text-xs" />
          </motion.button>

          {/* Fullscreen editorial menu trigger (available on both mobile and desktop) */}
          <button
            type="button"
            onClick={openMenu}
            aria-label={t('nav.openMenu')}
            className="inline-flex items-center justify-center w-11 h-11 text-ink hover:text-accent transition-colors"
          >
            <MenuIcon size={20} strokeWidth={1.25} />
          </button>
        </div>
      </div>
    </header>
  );
}
