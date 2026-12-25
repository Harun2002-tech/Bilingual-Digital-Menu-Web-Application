import { motion } from 'framer-motion';
import { Home, UtensilsCrossed, ShoppingBag, User, Bot } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useCart } from '@/contexts/CartContext';
import type { NavRoute } from '@/types';

interface BottomNavProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  onOpenOrders: () => void;
  onOpenAi: () => void;
}

export default function BottomNav({ activeRoute, onNavigate, onOpenOrders, onOpenAi }: BottomNavProps) {
  const { t } = useLanguage();
  const { totalItems } = useCart();

  const tabs: { key: string; route: NavRoute | null; icon: typeof Home; label: string; action: () => void }[] = [
    { key: 'home', route: 'home', icon: Home, label: t.nav.home, action: () => onNavigate('home') },
    { key: 'menu', route: 'menu', icon: UtensilsCrossed, label: t.nav.allMenu, action: () => onNavigate('menu') },
    { key: 'orders', route: 'orders', icon: ShoppingBag, label: t.nav.orders, action: onOpenOrders },
    { key: 'profile', route: 'profile', icon: User, label: t.nav.profile, action: () => onNavigate('profile') },
    { key: 'ai', route: null, icon: Bot, label: t.nav.aiWaiter, action: onOpenAi },
  ];

  return (
    <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border-t border-neutral-200 dark:border-neutral-800 safe-bottom">
      <div className="flex items-center justify-around h-14">
        {tabs.map((tab) => {
          const isActive = tab.route !== null && activeRoute === tab.route;
          return (
            <motion.button
              key={tab.key}
              whileTap={{ scale: 0.9 }}
              onClick={tab.action}
              className="relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full"
            >
              <div className="relative">
                <tab.icon
                  className={`w-5 h-5 transition-colors ${
                    isActive ? 'text-primary-600' : 'text-neutral-400 dark:text-neutral-500'
                  }`}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {tab.key === 'orders' && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-accent-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-neutral-900">
                    {totalItems}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-medium transition-colors leading-none ${
                  isActive ? 'text-primary-600' : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {tab.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary-600"
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
}
