import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  BellRing,
  CheckCircle2,
  CreditCard,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNotifications } from '@/contexts/NotificationsContext';
import type { OrderNotificationStatus } from '@/lib/orderNotifications';

interface NotificationPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCallWaiter: () => void;
}

const STATUS_ICON: Record<OrderNotificationStatus, typeof Bell> = {
  paid: CreditCard,
  preparing: UtensilsCrossed,
  ready: CheckCircle2,
  delivered: CheckCircle2,
};

const STATUS_STYLE: Record<OrderNotificationStatus, { icon: string; bg: string }> = {
  paid: {
    icon: 'text-success-600 dark:text-success-400',
    bg: 'bg-success-50 dark:bg-success-900/30',
  },
  preparing: {
    icon: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-900/30',
  },
  ready: {
    icon: 'text-primary-600 dark:text-primary-400',
    bg: 'bg-primary-50 dark:bg-primary-900/30',
  },
  delivered: {
    icon: 'text-neutral-600 dark:text-neutral-300',
    bg: 'bg-neutral-100 dark:bg-neutral-800',
  },
};

export default function NotificationPanel({
  isOpen,
  onClose,
  onOpenCallWaiter,
}: NotificationPanelProps) {
  const { t, lang } = useLanguage();
  const { notifications, markAllRead, hasOrder, permission, requestPermission } =
    useNotifications();
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    markAllRead();
  }, [isOpen, markAllRead]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleEnableNotifications = async () => {
    if (requesting) return;
    setRequesting(true);
    try {
      await requestPermission();
    } finally {
      setRequesting(false);
    }
  };

  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString(lang === 'am' ? 'am-ET' : 'en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-[60]"
          />
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label={t.notifications.title}
            className="fixed z-[61] top-16 left-3 right-3 sm:left-auto sm:right-4 sm:w-96 max-h-[75dvh] bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                  <Bell className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                </div>
                <h2 className="font-display text-base font-bold text-neutral-900 dark:text-white">
                  {t.notifications.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.actions.close}
                className="w-8 h-8 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <div className="w-14 h-14 rounded-full bg-neutral-100 dark:bg-neutral-800 mx-auto mb-3 flex items-center justify-center">
                    <Bell className="w-6 h-6 text-neutral-300 dark:text-neutral-600" />
                  </div>
                  <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
                    {t.notifications.empty}
                  </p>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">
                    {t.notifications.emptyHint}
                  </p>
                </div>
              ) : (
                <ul>
                  {notifications.map((notification) => {
                    const strings = t.notifications.status[notification.status];
                    const Icon = STATUS_ICON[notification.status];
                    const style = STATUS_STYLE[notification.status];
                    return (
                      <li
                        key={notification.id}
                        className="flex items-start gap-3 px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 last:border-b-0"
                      >
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${style.bg}`}
                        >
                          <Icon className={`w-4 h-4 ${style.icon}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-semibold text-neutral-900 dark:text-white leading-tight">
                              {strings.title}
                            </p>
                            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 shrink-0">
                              {formatTime(notification.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-snug mt-0.5">
                            {strings.body}
                          </p>
                          <p className="text-[10px] font-medium text-neutral-400 dark:text-neutral-500 mt-1">
                            {t.notifications.orderLabel} #{notification.orderId.slice(0, 8)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {hasOrder && (
              <div className="border-t border-neutral-100 dark:border-neutral-800 px-4 py-3 shrink-0">
                {permission === 'default' && (
                  <>
                    <button
                      type="button"
                      onClick={handleEnableNotifications}
                      disabled={requesting}
                      className="w-full h-10 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <BellRing className="w-4 h-4" />
                      {t.notifications.enable}
                    </button>
                    <p className="text-[11px] text-neutral-400 dark:text-neutral-500 text-center mt-2">
                      {t.notifications.enableHint}
                    </p>
                  </>
                )}
                {permission === 'granted' && (
                  <p className="text-xs font-medium text-success-700 dark:text-success-400 flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {t.notifications.enabled}
                  </p>
                )}
                {permission === 'denied' && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center leading-snug">
                    {t.notifications.blocked}
                  </p>
                )}
                {permission === 'unsupported' && (
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 text-center leading-snug">
                    {t.notifications.unsupported}
                  </p>
                )}
              </div>
            )}

            <div className="border-t border-neutral-100 dark:border-neutral-800 p-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCallWaiter();
                }}
                className="w-full h-10 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-sm font-semibold text-neutral-700 dark:text-neutral-200 flex items-center justify-center gap-2 transition-colors"
              >
                <BellRing className="w-4 h-4" />
                {t.notifications.callWaiter}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
