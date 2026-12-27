import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  NOTIFICATIONS_KEY,
  ORDER_ID_KEY,
  getLastOrderId,
  hasNotifiedStatus,
  markStatusNotified,
  readNotifications,
  writeNotifications,
  type OrderNotification,
  type OrderNotificationStatus,
} from '@/lib/orderNotifications';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  showBrowserNotification,
  type BrowserNotificationPermission,
} from '@/lib/browserNotifications';

const MAX_NOTIFICATIONS = 50;

interface NotificationsContextValue {
  notifications: OrderNotification[];
  unreadCount: number;
  hasOrder: boolean;
  permission: BrowserNotificationPermission;
  addNotification: (orderId: string, status: OrderNotificationStatus) => void;
  markAllRead: () => void;
  requestPermission: () => Promise<BrowserNotificationPermission>;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<OrderNotification[]>(() =>
    readNotifications(),
  );
  const [hasOrder, setHasOrder] = useState<boolean>(() => Boolean(getLastOrderId()));
  const [permission, setPermission] = useState<BrowserNotificationPermission>(() =>
    getBrowserNotificationPermission(),
  );

  useEffect(() => {
    const syncOrder = () => setHasOrder(Boolean(getLastOrderId()));
    const syncPermission = () => setPermission(getBrowserNotificationPermission());
    const onStorage = (event: StorageEvent) => {
      if (event.key === NOTIFICATIONS_KEY) setNotifications(readNotifications());
      if (event.key === ORDER_ID_KEY) syncOrder();
    };

    window.addEventListener('ours-cafe-order-changed', syncOrder);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);
    return () => {
      window.removeEventListener('ours-cafe-order-changed', syncOrder);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
    };
  }, []);

  const addNotification = useCallback(
    (orderId: string, status: OrderNotificationStatus) => {
      if (hasNotifiedStatus(orderId, status)) return;
      markStatusNotified(orderId, status);

      const notification: OrderNotification = {
        id: `${orderId}:${status}`,
        orderId,
        status,
        createdAt: Date.now(),
        read: false,
      };

      setNotifications((prev) => {
        const next = [
          notification,
          ...prev.filter((item) => item.id !== notification.id),
        ].slice(0, MAX_NOTIFICATIONS);
        writeNotifications(next);
        return next;
      });

      const strings = t.notifications.status[status];
      const body = `${t.notifications.orderLabel} #${orderId.slice(0, 8)} · ${strings.body}`;
      void showBrowserNotification(strings.title, {
        body,
        tag: notification.id,
        data: { url: window.location.href, orderId, status },
      });
    },
    [t],
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      if (!prev.some((item) => !item.read)) return prev;
      const next = prev.map((item) => ({ ...item, read: true }));
      writeNotifications(next);
      return next;
    });
  }, []);

  const requestPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setPermission(result);
    return result;
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications],
  );

  const value = useMemo<NotificationsContextValue>(
    () => ({
      notifications,
      unreadCount,
      hasOrder,
      permission,
      addNotification,
      markAllRead,
      requestPermission,
    }),
    [
      notifications,
      unreadCount,
      hasOrder,
      permission,
      addNotification,
      markAllRead,
      requestPermission,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}
