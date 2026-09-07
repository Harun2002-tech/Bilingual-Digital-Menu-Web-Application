import { motion, AnimatePresence } from 'framer-motion';
import { X, Home, UtensilsCrossed, ShoppingBag, Info, Moon, Sun, Languages, MapPin, Coffee, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDarkMode } from '@/contexts/DarkModeContext';
import { useCart } from '@/contexts/CartContext';
import type { NavRoute } from '@/types';

interface SideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: NavRoute) => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
}

export default function SideDrawer({ isOpen, onClose, onNavigate, onOpenAbout, onOpenAdmin }: SideDrawerProps) {
  const { lang, t, toggleLang } = useLanguage();
  const { isDark, toggle: toggleDark } = useDarkMode();
  const { totalItems, openCart } = useCart();

  const handleNavigate = (route: NavRoute) => {
    onNavigate(route);
    onClose();
  };

  const handleOpenCart = () => {
    openCart();
    onClose();
  };

  const handleOpenAbout = () => {
    onOpenAbout();
    onClose();
  };

  const handleOpenAdmin = () => {
    onOpenAdmin();
    onClose();
  };

  const menuItems = [
    { icon: Home, label: t.sidebar.home, action: () => handleNavigate('home') },
    { icon: UtensilsCrossed, label: t.sidebar.menu, action: () => handleNavigate('menu') },
    { icon: ShoppingBag, label: t.sidebar.orders, action: handleOpenCart, badge: totalItems },
    { icon: Info, label: t.sidebar.about, action: handleOpenAbout },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed left-0 top-0 bottom-0 w-[280px] bg-white dark:bg-neutral-900 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="relative h-24 bg-gradient-to-br from-primary-500 to-primary-700 px-5 flex items-end justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                  <Coffee className="w-5 h-5 text-white" strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-white leading-tight">{t.sidebar.title}</h2>
                  <div className="flex items-center gap-1 text-xs text-white/80">
                    <MapPin className="w-3 h-3" />
                    {t.location}
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Menu items */}
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {menuItems.map((item) => (
                <button
                  key={item.label}
                  onClick={item.action}
                  className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors group"
                >
                  <item.icon className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                  <span className="font-medium text-sm text-neutral-700 dark:text-neutral-200 flex-1 text-left">
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-accent-500 text-white text-xs font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>

            {/* Settings section */}
            <div className="border-t border-neutral-100 dark:border-neutral-800 px-3 py-4 space-y-1">
              {/* Admin Dashboard */}
              <button
                onClick={handleOpenAdmin}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors group"
              >
                <ShieldCheck className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                <span className="font-medium text-sm text-neutral-700 dark:text-neutral-200 flex-1 text-left">
                  {t.sidebar.admin}
                </span>
              </button>

              {/* Language toggle */}
              <button
                onClick={toggleLang}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors group"
              >
                <Languages className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors" />
                <span className="font-medium text-sm text-neutral-700 dark:text-neutral-200 flex-1 text-left">
                  {t.sidebar.language}
                </span>
                <span className="text-sm font-semibold text-primary-600 dark:text-primary-400">
                  {lang === 'en' ? '🇬🇧 EN' : '🇪🇹 አማ'}
                </span>
              </button>

              {/* Dark mode toggle */}
              <button
                onClick={toggleDark}
                className="w-full flex items-center gap-3 px-3 py-3 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors group"
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-warning-400 transition-colors" />
                ) : (
                  <Moon className="w-5 h-5 text-neutral-500 dark:text-neutral-400 group-hover:text-primary-600 transition-colors" />
                )}
                <span className="font-medium text-sm text-neutral-700 dark:text-neutral-200 flex-1 text-left">
                  {t.sidebar.darkMode}
                </span>
                <span className={`w-10 h-6 rounded-full transition-colors flex items-center ${isDark ? 'bg-primary-600' : 'bg-neutral-300'}`}>
                  <motion.span
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`w-5 h-5 rounded-full bg-white shadow-sm mx-0.5 ${isDark ? 'ml-auto' : ''}`}
                  />
                </span>
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
