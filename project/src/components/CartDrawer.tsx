import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Send,
  CreditCard,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTable } from '@/contexts/TableContext';
import { supabase } from '@/lib/supabase';
import { ORDER_ID_KEY, getLastOrderId } from '@/lib/orderNotifications';
import {
  ORDER_IDS_EVENT,
  ORDER_IDS_KEY,
  readOrderIds,
  rememberOrderId,
} from '@/lib/orderHistory';
import ChapaCheckoutModal from '@/components/ChapaCheckoutModal';
import type { CustomerOrder, PaymentStatus } from '@/types';

const WHATSAPP_NUMBER = '251990348484';

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  preparing: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400',
  ready: 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400',
  completed: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400',
  cancelled: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
};

const PAYMENT_BADGES: Record<
  PaymentStatus,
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

type DrawerTab = 'cart' | 'orders';

export default function CartDrawer() {
  const { items, isOpen, closeCart, increaseQty, decreaseQty, removeItem, clearCart, totalPrice, totalItems, submitOrder } = useCart();
  const { lang, t } = useLanguage();
  const { tableNumber } = useTable();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('cart');
  const [orderIds, setOrderIds] = useState<string[]>(() => readOrderIds());
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const itemsRef = useRef(items);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    const syncOrderIds = () => {
      const last = getLastOrderId();
      if (last) rememberOrderId(last);
      setOrderIds(readOrderIds());
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === ORDER_IDS_KEY || event.key === ORDER_ID_KEY) syncOrderIds();
    };

    syncOrderIds();
    window.addEventListener('ours-cafe-order-changed', syncOrderIds);
    window.addEventListener(ORDER_IDS_EVENT, syncOrderIds);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('ours-cafe-order-changed', syncOrderIds);
      window.removeEventListener(ORDER_IDS_EVENT, syncOrderIds);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const hasOrders = readOrderIds().length > 0;
      setActiveTab(itemsRef.current.length === 0 && hasOrders ? 'orders' : 'cart');
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'orders') return;
    if (orderIds.length === 0) {
      setOrders([]);
      setOrdersLoading(false);
      setOrdersError(false);
      return;
    }

    let cancelled = false;

    async function loadOrders(initial: boolean) {
      if (initial) setOrdersLoading(true);
      try {
        const { data, error } = await supabase.rpc('get_orders_by_ids', {
          p_order_ids: orderIds.slice(0, 50),
        });
        if (cancelled) return;
        if (error) throw error;
        setOrders((data ?? []) as CustomerOrder[]);
        setOrdersError(false);
      } catch {
        if (!cancelled) setOrdersError(true);
      } finally {
        if (!cancelled && initial) setOrdersLoading(false);
      }
    }

    void loadOrders(true);
    const interval = window.setInterval(() => {
      void loadOrders(false);
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [isOpen, activeTab, orderIds, reloadKey]);

  const sendWhatsAppOrder = async () => {
    if (items.length === 0) return;
    const orderId = await submitOrder();
    if (orderId) {
      try {
        localStorage.setItem(ORDER_ID_KEY, orderId);
        rememberOrderId(orderId);
        window.dispatchEvent(new CustomEvent('ours-cafe-order-changed'));
      } catch { /* ignore */ }
    }
    const itemList = items
      .map((item, i) => {
        const name = lang === 'en' ? item.name_en : item.name_am;
        return `${i + 1}. ${name} x${item.quantity} - ${item.price * item.quantity} ${t.currency}`;
      })
      .join('\n');
    const tableLine = tableNumber
      ? (lang === 'en' ? `\n📍 Table: ${tableNumber}` : `\n📍 ጠረጴዛ: ${tableNumber}`)
      : '';
    const message =
      lang === 'en'
        ? `Hello Ours Cafe! I'd like to order:${tableLine}\n\n${itemList}\n\nTotal: ${totalPrice} ${t.currency}\n\nThank you!`
        : `"ሰላም አወርስ ካፌ! ማዘዝ እፈልጋለሁ።:${tableLine}\n\n${itemList}\n\nጠቅላላ: ${totalPrice} ${t.currency}\n\nአመሰግናለሁ!`;
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:w-[420px] bg-white dark:bg-neutral-900 z-50 flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                <h2 className="font-bold text-lg text-neutral-900 dark:text-white">{t.cart.title}</h2>
                {totalItems > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 text-xs font-semibold">
                    {totalItems} {totalItems === 1 ? t.cart.item : t.cart.items}
                  </span>
                )}
              </div>
              <button
                onClick={closeCart}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-4 pt-3 pb-2 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
                {([
                  { key: 'cart' as const, label: t.cart.tabCart, badge: totalItems },
                  { key: 'orders' as const, label: t.cart.tabOrders, badge: orderIds.length },
                ]).map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex-1 h-9 rounded-lg text-sm font-semibold flex items-center justify-center gap-1.5 transition-all ${
                      activeTab === tab.key
                        ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200'
                    }`}
                  >
                    {tab.label}
                    {tab.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 text-[10px] font-bold leading-none">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === 'cart' ? (
              <>
                {/* Items */}
                {items.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
                    <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
                      <ShoppingBag className="w-10 h-10 text-neutral-300 dark:text-neutral-600" />
                    </div>
                    <p className="font-semibold text-neutral-700 dark:text-neutral-200 mb-1">{t.cart.empty}</p>
                    <p className="text-sm text-neutral-400 dark:text-neutral-500 mb-4">{t.cart.emptyHint}</p>
                    <button
                      onClick={closeCart}
                      className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 transition-colors"
                    >
                      {t.cart.backToMenu}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
                      <AnimatePresence>
                        {items.map((item) => {
                          const name = lang === 'en' ? item.name_en : item.name_am;
                          return (
                            <motion.div
                              key={item.id}
                              layout
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="flex gap-3 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-100 dark:border-neutral-700/50"
                            >
                              <img
                                src={item.image_url}
                                alt={name}
                                className="w-16 h-16 rounded-xl object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <h3 className="font-semibold text-sm text-neutral-900 dark:text-white line-clamp-1 mb-0.5">
                                  {name}
                                </h3>
                                <p className="text-sm font-bold text-primary-600 dark:text-primary-400">
                                  {item.price} {t.currency}
                                </p>
                                <div className="flex items-center justify-between mt-2">
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      onClick={() => decreaseQty(item.id)}
                                      className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-700 border border-neutral-200 dark:border-neutral-600 hover:border-primary-400 flex items-center justify-center transition-colors"
                                    >
                                      <Minus className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                                    </button>
                                    <span className="w-8 text-center text-sm font-semibold text-neutral-800 dark:text-white">
                                      {item.quantity}
                                    </span>
                                    <button
                                      onClick={() => increaseQty(item.id)}
                                      className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-700 border border-neutral-200 dark:border-neutral-600 hover:border-primary-400 flex items-center justify-center transition-colors"
                                    >
                                      <Plus className="w-3.5 h-3.5 text-neutral-600 dark:text-neutral-300" />
                                    </button>
                                  </div>
                                  <button
                                    onClick={() => removeItem(item.id)}
                                    className="w-7 h-7 rounded-lg hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center justify-center transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-error-400" />
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>

                    {/* Footer */}
                    <div className="border-t border-neutral-100 dark:border-neutral-800 px-5 py-4 space-y-3 bg-white dark:bg-neutral-900">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-500 dark:text-neutral-400">{t.cart.subtotal}</span>
                        <span className="text-lg font-bold text-neutral-900 dark:text-white">
                          {totalPrice} {t.currency}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-neutral-700 dark:text-neutral-200">{t.cart.total}</span>
                        <span className="text-xl font-bold text-primary-600 dark:text-primary-400">
                          {totalPrice} {t.currency}
                        </span>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => setCheckoutOpen(true)}
                        className="w-full h-12 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-primary-600/20"
                      >
                        <CreditCard className="w-4 h-4" />
                        {t.payment.payOnline}
                      </motion.button>
                      <p className="text-center text-[11px] font-medium text-neutral-400 dark:text-neutral-500 -my-1">
                        {t.payment.or}
                      </p>
                      <motion.button
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={sendWhatsAppOrder}
                        className="w-full h-12 rounded-xl bg-success-500 hover:bg-success-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-success-500/20"
                      >
                        <Send className="w-4 h-4" />
                        {t.actions.sendOrder}
                      </motion.button>
                      <button
                        onClick={clearCart}
                        className="w-full h-10 rounded-xl text-neutral-500 dark:text-neutral-400 hover:text-error-500 text-sm font-medium transition-colors"
                      >
                        {t.actions.clearCart}
                      </button>
                    </div>
                  </>
                )}
              </>
            ) : (
              <div className="flex-1 overflow-y-auto px-4 py-4">
                {orderIds.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
                      <Receipt className="w-10 h-10 text-neutral-300 dark:text-neutral-600" />
                    </div>
                    <p className="font-semibold text-neutral-700 dark:text-neutral-200 mb-1">{t.cart.ordersEmpty}</p>
                    <p className="text-sm text-neutral-400 dark:text-neutral-500">{t.cart.ordersEmptyHint}</p>
                  </div>
                ) : ordersLoading && orders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20">
                    <div className="w-8 h-8 border-3 border-neutral-300 border-t-primary-500 rounded-full animate-spin mb-3" />
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">{t.cart.ordersLoading}</p>
                  </div>
                ) : ordersError && orders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <p className="text-sm font-medium text-error-600 dark:text-error-400 mb-3">{t.cart.ordersError}</p>
                    <button
                      onClick={() => setReloadKey((key) => key + 1)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-semibold hover:opacity-90 transition-opacity"
                    >
                      <RefreshCw className="w-4 h-4" />
                      {t.cart.retry}
                    </button>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="w-20 h-20 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4">
                      <Receipt className="w-10 h-10 text-neutral-300 dark:text-neutral-600" />
                    </div>
                    <p className="font-semibold text-neutral-700 dark:text-neutral-200 mb-1">{t.cart.ordersEmpty}</p>
                    <p className="text-sm text-neutral-400 dark:text-neutral-500">{t.cart.ordersEmptyHint}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ordersError && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-error-50 dark:bg-error-900/20 text-error-600 dark:text-error-400 text-xs font-medium">
                        <span>{t.cart.ordersError}</span>
                        <button
                          onClick={() => setReloadKey((key) => key + 1)}
                          className="inline-flex items-center gap-1 font-semibold shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          {t.cart.retry}
                        </button>
                      </div>
                    )}
                    {orders.map((order) => {
                      const statusLabel =
                        t.cart.orderStatus[order.status as keyof typeof t.cart.orderStatus] ?? order.status;
                      const placedAt = new Date(order.created_at).toLocaleString(
                        lang === 'en' ? 'en-US' : 'am-ET',
                        { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
                      );
                      const payment = order.payment_status
                        ? PAYMENT_BADGES[order.payment_status]
                        : undefined;
                      const orderItems = Array.isArray(order.items_json) ? order.items_json : [];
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
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  STATUS_COLORS[order.status] ?? ''
                                }`}
                              >
                                {statusLabel}
                              </span>
                              {payment && order.payment_status !== 'unpaid' && (
                                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${payment.color}`}>
                                  {t.payment[payment.labelKey]}
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-neutral-400 dark:text-neutral-500 shrink-0">{placedAt}</span>
                          </div>

                          {order.table_number ? (
                            <span className="inline-block mb-3 px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400 text-xs font-bold">
                              {t.table.badge} {order.table_number}
                            </span>
                          ) : (
                            <span className="inline-block mb-3 px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 text-xs font-medium">
                              {t.table.takeaway}
                            </span>
                          )}

                          <div className="space-y-1.5 mb-3">
                            {orderItems.map((item, index) => (
                              <div key={index} className="flex items-center gap-2 text-sm">
                                <img
                                  src={item.image_url}
                                  alt=""
                                  className="w-8 h-8 rounded-lg object-cover shrink-0"
                                />
                                <span className="text-neutral-700 dark:text-neutral-200 flex-1 line-clamp-1">
                                  {lang === 'en' ? item.name_en : item.name_am}
                                </span>
                                <span className="text-neutral-500 dark:text-neutral-400 shrink-0">
                                  x{item.quantity}
                                </span>
                                <span className="font-semibold text-neutral-900 dark:text-white shrink-0">
                                  {Number(item.price) * item.quantity} {t.currency}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">
                              {t.cart.order} #{order.id.slice(0, 8)}
                            </span>
                            <span className="font-bold text-neutral-900 dark:text-white">
                              {t.cart.total}: {order.total_price} {t.currency}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
      <ChapaCheckoutModal isOpen={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </>
  );
}
