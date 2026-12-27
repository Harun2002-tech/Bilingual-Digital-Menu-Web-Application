import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  LogOut,
  UtensilsCrossed,
  Receipt,
  BellRing,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Clock,
  Package,
  QrCode,
  Loader2,
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDarkMode } from '@/contexts/DarkModeContext';
import { useAdmin } from '@/contexts/AdminContext';
import { supabase } from '@/lib/supabase';
import { AdminApiError, callAdminApi } from '@/lib/adminApi';
import { playRequestSound } from '@/lib/sounds';
import type { MenuItem, Order, ServiceRequest } from '@/types';
import TableQRGenerator from '@/components/TableQRGenerator';

interface AdminDashboardProps {
  onExit: () => void;
}

const MENU_CATEGORIES = [
  'breakfast', 'juice', 'cake', 'mouqeta', 'sandwich',
  'burgers', 'club_sandwich', 'pizza', 'shiro', 'rice', 'salad',
  'fish', 'pasta', 'fruit_mix', 'cold_drinks', 'coffee', 'hot_drinks',
];

const DIET_OPTIONS = ['all', 'fasting', 'non_fasting'];

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  preparing: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400',
  ready: 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400',
  completed: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400',
  cancelled: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  served: 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400',
};

const PAYMENT_BADGE_CONFIG: Record<
  string,
  {
    labelKey: 'badgePaid' | 'badgePending' | 'badgeFailed' | 'badgeCancelled' | 'badgeUnpaid';
    color: string;
  }
> = {
  paid: {
    labelKey: 'badgePaid',
    color: 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400',
  },
  pending: {
    labelKey: 'badgePending',
    color: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  },
  failed: {
    labelKey: 'badgeFailed',
    color: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  },
  cancelled: {
    labelKey: 'badgeCancelled',
    color: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  },
  unpaid: {
    labelKey: 'badgeUnpaid',
    color: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400',
  },
};

const REQUEST_EMOJIS: Record<string, string> = {
  call_waiter: '🙋',
  water: '💧',
  utensils: '🍴',
  clean_table: '🧹',
};

type Tab = 'menu' | 'orders' | 'requests' | 'qr';

interface MenuItemFormValues {
  name_en: string;
  name_am: string;
  description_en: string;
  description_am: string;
  price: number;
  category: string;
  image_url: string;
  diet: string;
  is_special: boolean;
  is_available: boolean;
}

export default function AdminDashboard({ onExit }: AdminDashboardProps) {
  const { t } = useLanguage();
  const { isDark, toggle: toggleDark } = useDarkMode();
  const { logout } = useAdmin();
  const [activeTab, setActiveTab] = useState<Tab>('menu');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const requestsRef = useRef<ServiceRequest[]>([]);
  const requestsInitializedRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2000);
  }, []);

  useEffect(() => {
    requestsRef.current = requests;
  }, [requests]);

  const handleActionError = useCallback(
    (err: unknown) => {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        void logout();
        onExit();
        return;
      }
      console.error('Admin action failed', err);
      showToast(t.admin.actionError);
    },
    [logout, onExit, showToast, t],
  );

  const fetchData = useCallback(async () => {
    try {
      const [menuOverview, overview] = await Promise.all([
        callAdminApi<{ items: MenuItem[] }>({ action: 'list_menu' }),
        callAdminApi<{ orders: Order[]; requests: ServiceRequest[] }>({ action: 'list' }),
      ]);
      setMenuItems(menuOverview.items ?? []);
      const nextOrders = overview.orders ?? [];
      const nextRequests = overview.requests ?? [];
      const previousRequests = requestsRef.current;
      const hasNewPendingRequest =
        requestsInitializedRef.current &&
        nextRequests.some(
          (req) =>
            req.status === 'pending' &&
            !previousRequests.some((prev) => prev.id === req.id),
        );
      requestsRef.current = nextRequests;
      requestsInitializedRef.current = true;
      if (hasNewPendingRequest) playRequestSound();
      setOrders(nextOrders);
      setRequests(nextRequests);
    } catch (err) {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
        void logout();
        onExit();
        return;
      }
      console.error('Failed to load admin dashboard data', err);
    }
    setLoading(false);
  }, [logout, onExit]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [fetchData]);

  useEffect(() => {
    const channel = supabase
      .channel('admin-live')
      .on('broadcast', { event: 'order_insert' }, () => {
        void fetchData();
      })
      .on('broadcast', { event: 'request_insert' }, () => {
        void fetchData();
      })
      .on('broadcast', { event: 'request_update' }, () => {
        void fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchData]);

  const handleLogout = () => {
    void logout();
    onExit();
  };

  const updateItem = async (id: string, updates: Partial<MenuItem>) => {
    try {
      await callAdminApi({ ...updates, action: 'update_menu_item', id });
      showToast(t.admin.saved);
      await fetchData();
    } catch (err) {
      handleActionError(err);
    }
  };

  const deleteItem = async (id: string) => {
    if (!confirm(t.admin.confirmDelete)) return;
    try {
      await callAdminApi({ action: 'delete_menu_item', id });
      showToast(t.admin.deleted);
      await fetchData();
    } catch (err) {
      handleActionError(err);
    }
  };

  const saveMenuItem = async (id: string | null, values: MenuItemFormValues) => {
    if (id) {
      await callAdminApi({ ...values, action: 'update_menu_item', id });
    } else {
      await callAdminApi({ ...values, action: 'create_menu_item' });
    }
  };

  const updateOrderStatus = async (id: string, status: string) => {
    try {
      await callAdminApi({ action: 'update_order_status', id, status });
      await fetchData();
    } catch (err) {
      handleActionError(err);
    }
  };

  const updateRequestStatus = async (id: string, status: string) => {
    try {
      await callAdminApi({ action: 'update_request_status', id, status });
      await fetchData();
    } catch (err) {
      handleActionError(err);
    }
  };

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'pending').length;

  const tabs: { key: Tab; icon: typeof UtensilsCrossed; label: string; badge?: number }[] = [
    { key: 'menu', icon: UtensilsCrossed, label: t.admin.tabMenu },
    { key: 'orders', icon: Receipt, label: t.admin.tabOrders, badge: pendingOrdersCount },
    { key: 'requests', icon: BellRing, label: t.admin.tabRequests, badge: pendingRequestsCount },
    { key: 'qr', icon: QrCode, label: t.admin.tabQR },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      {/* Admin Header */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-neutral-900/90 backdrop-blur-xl border-b border-neutral-200 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center gap-3">
          <button
            onClick={onExit}
            className="w-9 h-9 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-300" />
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-neutral-800 to-neutral-950 flex items-center justify-center shrink-0">
              <ShieldIcon />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold text-neutral-900 dark:text-white leading-tight truncate">
                {t.admin.title}
              </h1>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-tight">{t.brand}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={toggleDark}
              className="w-9 h-9 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 flex items-center justify-center transition-colors"
            >
              {isDark ? <SunIcon /> : <MoonIcon />}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-error-50 dark:bg-error-900/20 hover:bg-error-100 dark:hover:bg-error-900/40 text-error-600 dark:text-error-400 text-sm font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t.admin.logout}</span>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`relative flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-semibold transition-all ${
                activeTab === tab.key
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900'
                  : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-accent-500 text-white text-[10px] font-bold leading-none">
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard icon={Receipt} label={t.admin.totalOrders} value={orders.length} color="primary" />
          <StatCard icon={Clock} label={t.admin.pendingOrders} value={pendingOrdersCount} color="warning" />
          <StatCard icon={Package} label={t.admin.totalItems} value={menuItems.length} color="secondary" />
          <StatCard icon={BellRing} label={t.admin.pendingRequests} value={pendingRequestsCount} color="accent" />
        </div>
      </div>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-3 border-neutral-300 border-t-primary-500 rounded-full animate-spin" />
          </div>
        ) : activeTab === 'menu' ? (
          <MenuTab
            items={menuItems}
            onEdit={(item) => { setEditingItem(item); setShowForm(true); }}
            onAdd={() => { setEditingItem(null); setShowForm(true); }}
            onToggleAvailability={(item) => updateItem(item.id, { is_available: !item.is_available })}
            onDelete={deleteItem}
          />
        ) : activeTab === 'orders' ? (
          <OrdersTab orders={orders} onStatusChange={updateOrderStatus} />
        ) : activeTab === 'requests' ? (
          <RequestsTab requests={requests} onStatusChange={updateRequestStatus} />
        ) : (
          <TableQRGenerator />
        )}
      </main>

      {/* Edit/Add Form Modal */}
      <AnimatePresence>
        {showForm && (
          <ItemFormModal
            item={editingItem}
            onClose={() => setShowForm(false)}
            onSave={saveMenuItem}
            onError={handleActionError}
            onSaved={() => {
              setShowForm(false);
              void fetchData();
              showToast(t.admin.saved);
            }}
          />
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-2xl"
          >
            <Check className="w-5 h-5 text-success-400 dark:text-success-600" />
            <span className="text-sm font-semibold">{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  function ShieldIcon() {
    return (
      <svg className="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path d="M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6l8-4z" />
      </svg>
    );
  }
  function SunIcon() {
    return <svg className="w-4 h-4 text-warning-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
  }
  function MoonIcon() {
    return <svg className="w-4 h-4 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>;
  }
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Clock; label: string; value: number; color: string }) {
  const colorMap: Record<string, string> = {
    primary: 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400',
    warning: 'bg-warning-50 dark:bg-warning-900/20 text-warning-600 dark:text-warning-400',
    secondary: 'bg-secondary-50 dark:bg-secondary-900/20 text-secondary-600 dark:text-secondary-400',
    accent: 'bg-accent-50 dark:bg-accent-900/20 text-accent-600 dark:text-accent-400',
  };
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${colorMap[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-neutral-400 dark:text-neutral-500 leading-tight">{label}</p>
        <p className="text-xl font-bold text-neutral-900 dark:text-white leading-tight">{value}</p>
      </div>
    </div>
  );
}

function MenuTab({
  items,
  onEdit,
  onAdd,
  onToggleAvailability,
  onDelete,
}: {
  items: MenuItem[];
  onEdit: (item: MenuItem) => void;
  onAdd: () => void;
  onToggleAvailability: (item: MenuItem) => void;
  onDelete: (id: string) => void;
}) {
  const { lang, t } = useLanguage();
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-bold text-neutral-900 dark:text-white">{t.admin.tabMenu}</h2>
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={onAdd}
          className="flex items-center gap-1.5 h-9 px-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          {t.admin.addItem}
        </motion.button>
      </div>

      <div className="space-y-2">
        {items.map((item) => {
          const name = lang === 'en' ? item.name_en : item.name_am;
          return (
            <div
              key={item.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800"
            >
              <img src={item.image_url} alt={name} className="w-12 h-12 rounded-xl object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm text-neutral-900 dark:text-white line-clamp-1">{name}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-sm font-bold text-primary-600 dark:text-primary-400">{item.price} {t.currency}</span>
                  <span className="text-xs text-neutral-400 dark:text-neutral-500">·</span>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">{t.categories[item.category as keyof typeof t.categories] ?? item.category}</span>
                </div>
              </div>
              <button
                onClick={() => onToggleAvailability(item)}
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  item.is_available
                    ? 'bg-success-100 dark:bg-success-900/30 text-success-700 dark:text-success-400'
                    : 'bg-error-100 dark:bg-error-900/30 text-error-700 dark:text-error-400'
                }`}
              >
                {item.is_available ? t.admin.inStock : t.admin.outOfStock}
              </button>
              <button
                onClick={() => onEdit(item)}
                className="shrink-0 w-8 h-8 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors"
              >
                <Pencil className="w-4 h-4 text-neutral-500 dark:text-neutral-400" />
              </button>
              <button
                onClick={() => onDelete(item.id)}
                className="shrink-0 w-8 h-8 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-4 h-4 text-error-400" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrdersTab({
  orders,
  onStatusChange,
}: {
  orders: Order[];
  onStatusChange: (id: string, status: string) => void;
}) {
  const { lang, t } = useLanguage();

  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
          <Receipt className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
        </div>
        <p className="text-neutral-400 dark:text-neutral-500 text-sm font-medium">{t.admin.noOrders}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const items = (order.items_json ?? []) as { name_en: string; name_am: string; quantity: number; price: number; image_url: string }[];
        const time = new Date(order.created_at).toLocaleTimeString(lang === 'en' ? 'en-US' : 'am-ET', { hour: '2-digit', minute: '2-digit' });
        const payment = order.payment_status ? PAYMENT_BADGE_CONFIG[order.payment_status] : undefined;
        return (
          <div
            key={order.id}
            className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800"
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sm text-neutral-900 dark:text-white">
                  #{order.id.slice(0, 8)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[order.status] ?? ''}`}
                >
                  {t.admin[order.status as keyof typeof t.admin] ?? order.status}
                </span>
                {order.table_number ? (
                  <span className="px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-xs font-bold">
                    {t.table.badge} {order.table_number}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 text-xs font-medium">
                    {t.table.takeaway}
                  </span>
                )}
                {payment && order.payment_status !== 'unpaid' && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${payment.color}`}
                  >
                    {t.payment[payment.labelKey]}
                  </span>
                )}
              </div>
              <span className="text-xs text-neutral-400 dark:text-neutral-500 shrink-0">{time}</span>
            </div>

            <div className="space-y-1.5 mb-3">
              {items.map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                  <img src={item.image_url} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
                  <span className="text-neutral-700 dark:text-neutral-200 flex-1 line-clamp-1">
                    {lang === 'en' ? item.name_en : item.name_am}
                  </span>
                  <span className="text-neutral-500 dark:text-neutral-400 shrink-0">x{item.quantity}</span>
                  <span className="font-semibold text-neutral-900 dark:text-white shrink-0">{item.price * item.quantity} {t.currency}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <span className="font-bold text-neutral-900 dark:text-white">{t.admin.total}: {order.total_price} {t.currency}</span>
              <div className="flex gap-1.5">
                {order.status === 'pending' && (
                  <button
                    onClick={() => onStatusChange(order.id, 'preparing')}
                    className="px-3 py-1.5 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-xs font-semibold hover:bg-primary-100 dark:hover:bg-primary-900/50 transition-colors"
                  >
                    {t.admin.markPreparing}
                  </button>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => onStatusChange(order.id, 'ready')}
                    className="px-3 py-1.5 rounded-lg bg-success-50 dark:bg-success-900/30 text-success-700 dark:text-success-400 text-xs font-semibold hover:bg-success-100 dark:hover:bg-success-900/50 transition-colors"
                  >
                    {t.admin.markReady}
                  </button>
                )}
                {order.status === 'ready' && (
                  <button
                    onClick={() => onStatusChange(order.id, 'completed')}
                    className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
                  >
                    {t.admin.markCompleted}
                  </button>
                )}
                {(order.status === 'pending' || order.status === 'preparing') && (
                  <button
                    onClick={() => onStatusChange(order.id, 'cancelled')}
                    className="px-3 py-1.5 rounded-lg bg-error-50 dark:bg-error-900/20 text-error-600 dark:text-error-400 text-xs font-semibold hover:bg-error-100 dark:hover:bg-error-900/40 transition-colors"
                  >
                    {t.admin.markCancelled}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RequestsTab({
  requests,
  onStatusChange,
}: {
  requests: ServiceRequest[];
  onStatusChange: (id: string, status: string) => void;
}) {
  const { t } = useLanguage();

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
          <BellRing className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
        </div>
        <p className="text-neutral-400 dark:text-neutral-500 text-sm font-medium">{t.admin.noRequests}</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {requests.map((req) => {
        const time = new Date(req.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        const emoji = REQUEST_EMOJIS[req.request_type] ?? '🔔';
        const label = t.admin[req.request_type as keyof typeof t.admin] ?? req.request_type;
        return (
          <div
            key={req.id}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800"
          >
            <span className="text-2xl shrink-0">{emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-sm text-neutral-900 dark:text-white">{label}</p>
                {req.table_number ? (
                  <span className="px-1.5 py-0.5 rounded-md bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-[10px] font-bold">
                    {t.table.badge} {req.table_number}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 text-[10px] font-medium">
                    {t.table.takeaway}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400 dark:text-neutral-500">{time}</p>
            </div>
            <span className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[req.status] ?? ''}`}>
              {t.admin[req.status as keyof typeof t.admin] ?? req.status}
            </span>
            {req.status === 'pending' && (
              <button
                onClick={() => onStatusChange(req.id, 'served')}
                className="shrink-0 px-3 py-1.5 rounded-lg bg-success-50 dark:bg-success-900/30 text-success-700 dark:text-success-400 text-xs font-semibold hover:bg-success-100 dark:hover:bg-success-900/50 transition-colors"
              >
                {t.admin.markServed}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ItemFormModal({
  item,
  onClose,
  onSaved,
  onSave,
  onError,
}: {
  item: MenuItem | null;
  onClose: () => void;
  onSaved: () => void;
  onSave: (id: string | null, values: MenuItemFormValues) => Promise<void>;
  onError: (err: unknown) => void;
}) {
  const { t } = useLanguage();
  const isEditing = !!item;
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<MenuItemFormValues>({
    name_en: item?.name_en ?? '',
    name_am: item?.name_am ?? '',
    description_en: item?.description_en ?? '',
    description_am: item?.description_am ?? '',
    price: item?.price ?? 0,
    category: item?.category ?? 'breakfast',
    image_url: item?.image_url ?? '',
    diet: item?.diet ?? 'all',
    is_special: item?.is_special ?? false,
    is_available: item?.is_available ?? true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSave(item?.id ?? null, form);
      onSaved();
    } catch (err) {
      onError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl"
      >
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-br from-primary-500 to-primary-700 px-5 py-4 flex items-center justify-between z-10">
          <h2 className="font-display text-lg font-bold text-white">
            {isEditing ? t.admin.editItem : t.admin.addItem}
          </h2>
          <button
            onClick={onClose}
            disabled={submitting}
            className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 disabled:opacity-50 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t.admin.nameEn} value={form.name_en} onChange={(v) => setForm({ ...form, name_en: v })} />
            <FormField label={t.admin.nameAm} value={form.name_am} onChange={(v) => setForm({ ...form, name_am: v })} />
          </div>
          <FormField label={t.admin.descEn} value={form.description_en} onChange={(v) => setForm({ ...form, description_en: v })} textarea />
          <FormField label={t.admin.descAm} value={form.description_am} onChange={(v) => setForm({ ...form, description_am: v })} textarea />
          <div className="grid grid-cols-2 gap-3">
            <FormField label={t.admin.price} value={String(form.price)} onChange={(v) => setForm({ ...form, price: Number(v) || 0 })} type="number" />
            <div>
              <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">{t.admin.category}</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white"
              >
                {MENU_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{t.categories[cat as keyof typeof t.categories] ?? cat}</option>
                ))}
              </select>
            </div>
          </div>
          <FormField label={t.admin.imageUrl} value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} />
          <div>
            <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">{t.admin.diet}</label>
            <select
              value={form.diet}
              onChange={(e) => setForm({ ...form, diet: e.target.value })}
              className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white"
            >
              {DIET_OPTIONS.map((d) => (
                <option key={d} value={d}>{t.diet[d as keyof typeof t.diet] ?? d}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_special}
                onChange={(e) => setForm({ ...form, is_special: e.target.checked })}
                className="w-4 h-4 rounded accent-primary-600"
              />
              <span className="text-sm text-neutral-700 dark:text-neutral-200">{t.admin.isSpecial}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_available}
                onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                className="w-4 h-4 rounded accent-primary-600"
              />
              <span className="text-sm text-neutral-700 dark:text-neutral-200">{t.admin.isAvailable}</span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 text-sm font-semibold hover:bg-neutral-200 dark:hover:bg-neutral-700 disabled:opacity-50 transition-colors"
            >
              {t.admin.cancel}
            </button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-md shadow-primary-500/20 flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {t.admin.save}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function FormField({
  label,
  value,
  onChange,
  type = 'text',
  textarea = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  textarea?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 mb-1.5">{label}</label>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white resize-none"
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full h-10 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-primary-400 outline-none text-sm text-neutral-900 dark:text-white"
        />
      )}
    </div>
  );
}
