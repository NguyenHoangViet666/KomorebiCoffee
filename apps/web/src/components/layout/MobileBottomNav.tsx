import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { Calendar, Coffee, Home, ShoppingBag, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { selectCartCount, useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { MOTION } from '@/lib/motion';
import { RollingNumber } from '@/components/ui/EditorialPrimitives';

export function MobileBottomNav() {
  const { t } = useTranslation('common');
  const cartCount = useCartStore(selectCartCount);
  const cartBumpTick = useUIStore((s) => s.cartBumpTick);

  const tabs = [
    { to: '/', label: t('nav.home'), icon: Home, end: true },
    { to: '/menu', label: t('nav.menu'), icon: Coffee },
    { to: '/reservations', label: t('nav.reservations'), icon: Calendar },
    { to: '/cart', label: t('nav.cart'), icon: ShoppingBag, isCart: true },
    { to: '/account', label: t('nav.account'), icon: User },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper/95 backdrop-blur-md border-t border-line pb-safe"
    >
      <div className="grid grid-cols-5 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              data-cart-target={tab.isCart ? 'mobile' : undefined}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  isActive ? 'text-accent' : 'text-ink-muted'
                }`
              }
            >
              <motion.div
                key={tab.isCart ? cartBumpTick : undefined}
                initial={tab.isCart && cartBumpTick > 0 ? { scale: 1.25 } : false}
                animate={{ scale: 1 }}
                transition={{ duration: 0.35, ease: MOTION.ease.expo }}
                className="relative"
              >
                <Icon size={19} strokeWidth={1.25} />
                {tab.isCart && cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 bg-accent text-paper font-mono text-[10px] flex items-center justify-center">
                    <RollingNumber value={cartCount} />
                  </span>
                )}
              </motion.div>
              <span className="font-mono text-[10px] tracking-[0.06em] truncate max-w-full px-1">
                {tab.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
