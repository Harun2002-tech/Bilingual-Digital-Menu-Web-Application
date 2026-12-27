import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { Menu, Moon, Sun, Star, Wifi, Bell, MapPin, Coffee, MapPinned } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDarkMode } from '@/contexts/DarkModeContext';
import { useTable } from '@/contexts/TableContext';
import { useNotifications } from '@/contexts/NotificationsContext';
import NotificationPanel from '@/components/NotificationPanel';

interface HeaderProps {
  onOpenSidebar: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenWiFi: () => void;
  onOpenPriceFilter: () => void;
  onOpenCallWaiter: () => void;
}

export default function Header({
  onOpenSidebar,
  searchQuery,
  onSearchChange,
  onOpenWiFi,
  onOpenPriceFilter,
  onOpenCallWaiter,
}: HeaderProps) {
  const { t } = useLanguage();
  const { isDark, toggle } = useDarkMode();
  const { tableNumber } = useTable();
  const { unreadCount } = useNotifications();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const closeNotifications = useCallback(() => setNotificationsOpen(false), []);
  const openCallWaiterFromPanel = useCallback(() => {
    setNotificationsOpen(false);
    onOpenCallWaiter();
  }, [onOpenCallWaiter]);

  return (
    <>
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl border-b border-neutral-200/60 dark:border-neutral-800/60">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        {/* Top row */}
        <div className="flex items-center gap-2 sm:gap-3 h-14 sm:h-16">
          {/* Hamburger */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onOpenSidebar}
            className="w-10 h-10 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors shrink-0"
            aria-label="Menu"
          >
            <Menu className="w-5 h-5 text-neutral-700 dark:text-neutral-300" />
          </motion.button>

          {/* Logo + Name + Location */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-md shrink-0">
              <Coffee className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-neutral-900 dark:text-white leading-tight truncate">
                {t.brand}
              </h1>
              <div className="flex items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400 leading-tight">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{t.location}</span>
              </div>
            </div>
          </div>

          {/* Right side badges */}
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Active Table Badge */}
            {tableNumber && (
              <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800/50">
                <MapPinned className="w-3.5 h-3.5 text-primary-600 dark:text-primary-400" />
                <span className="text-xs font-bold text-primary-700 dark:text-primary-300">
                  {t.table.badge} {tableNumber}
                </span>
              </div>
            )}

            {/* Rating */}
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-warning-50 dark:bg-warning-900/30 border border-warning-200 dark:border-warning-800/50">
              <Star className="w-3.5 h-3.5 text-warning-500 fill-warning-500" />
              <span className="text-xs font-bold text-warning-700 dark:text-warning-400">{t.badges.rating}</span>
            </div>

            {/* WiFi */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={onOpenWiFi}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-secondary-50 dark:bg-secondary-900/30 border border-secondary-200 dark:border-secondary-800/50 hover:bg-secondary-100 dark:hover:bg-secondary-900/50 transition-colors"
              aria-label={t.wifi.title}
            >
              <Wifi className="w-3.5 h-3.5 text-secondary-600 dark:text-secondary-400" />
              <span className="text-xs font-semibold text-secondary-700 dark:text-secondary-400">{t.badges.wifi}</span>
            </motion.button>

            {/* Dark mode toggle */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={toggle}
              className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
              aria-label="Toggle dark mode"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-warning-400" />
              ) : (
                <Moon className="w-4 h-4 text-neutral-600" />
              )}
            </motion.button>

            {/* Notifications */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setNotificationsOpen(true)}
              className="relative w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
              aria-label={t.notifications.title}
            >
              <Bell className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-neutral-900">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Search bar row */}
        <div className="pb-3">
          <div className="relative">
            <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.search.placeholder}
              className="w-full h-11 pl-10 pr-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 dark:focus:border-primary-600 focus:bg-white dark:focus:bg-neutral-900 focus:ring-2 focus:ring-primary-100 dark:focus:ring-primary-900/30 outline-none transition-all text-sm text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onOpenPriceFilter}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
              aria-label={t.priceFilter.title}
            >
              <svg className="w-4 h-4 text-neutral-500 dark:text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path d="M4 6h16M7 12h10m-7 6h4" />
              </svg>
            </motion.button>
          </div>
        </div>
      </div>
    </header>
    <NotificationPanel
      isOpen={notificationsOpen}
      onClose={closeNotifications}
      onOpenCallWaiter={openCallWaiterFromPanel}
    />
    </>
  );
}
