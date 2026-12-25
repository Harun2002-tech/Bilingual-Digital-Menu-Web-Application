import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, UtensilsCrossed, CheckCircle2, XCircle, PlusCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useLanguage } from '@/contexts/LanguageContext';
import { playCelebrationSound } from '@/lib/sounds';
import type { Order } from '@/types';

const ORDER_ID_KEY = 'ours_cafe_last_order_id';

const STATUS_ICONS: Record<string, typeof Clock> = {
  pending: Clock,
  preparing: UtensilsCrossed,
  ready: CheckCircle2,
  cancelled: XCircle,
  completed: CheckCircle2,
};

const STATUS_STYLES: Record<
  string,
  { color: string; bg: string; border: string; barColor: string; msgKey: string }
> = {
  pending: {
    color: 'text-warning-700 dark:text-warning-400',
    bg: 'bg-warning-50 dark:bg-warning-900/20',
    border: 'border-warning-200 dark:border-warning-800/50',
    barColor: 'bg-warning-500',
    msgKey: 'pending',
  },
  preparing: {
    color: 'text-orange-700 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-900/20',
    border: 'border-orange-200 dark:border-orange-800/50',
    barColor: 'bg-orange-500',
    msgKey: 'preparing',
  },
  ready: {
    color: 'text-success-700 dark:text-success-400',
    bg: 'bg-success-50 dark:bg-success-900/20',
    border: 'border-success-200 dark:border-success-800/50',
    barColor: 'bg-success-500',
    msgKey: 'ready',
  },
  cancelled: {
    color: 'text-error-700 dark:text-error-400',
    bg: 'bg-error-50 dark:bg-error-900/20',
    border: 'border-error-200 dark:border-error-800/50',
    barColor: 'bg-error-500',
    msgKey: 'cancelled',
  },
  completed: {
    color: 'text-neutral-700 dark:text-neutral-400',
    bg: 'bg-neutral-100 dark:bg-neutral-800',
    border: 'border-neutral-200 dark:border-neutral-700',
    barColor: 'bg-neutral-500',
    msgKey: 'completed',
  },
};

const PROGRESS_STEPS = ['pending', 'preparing', 'ready', 'completed'];

const PAYMENT_BADGE_CONFIG: Record<
  string,
  {
    labelKey: 'badgePaid' | 'badgePending' | 'badgeFailed' | 'badgeCancelled' | 'badgeUnpaid';
    className: string;
  }
> = {
  paid: {
    labelKey: 'badgePaid',
    className: 'bg-success-100 text-success-700 dark:bg-success-900/30 dark:text-success-400',
  },
  pending: {
    labelKey: 'badgePending',
    className: 'bg-white/70 text-warning-700 dark:bg-neutral-800/70 dark:text-warning-400',
  },
  failed: {
    labelKey: 'badgeFailed',
    className: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  },
  cancelled: {
    labelKey: 'badgeCancelled',
    className: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  },
  unpaid: {
    labelKey: 'badgeUnpaid',
    className: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400',
  },
};

function getProgress(status: string): number {
  const idx = PROGRESS_STEPS.indexOf(status);
  if (idx === -1) return 0;
  return ((idx + 1) / PROGRESS_STEPS.length) * 100;
}

function getLastOrderId(): string | null {
  try {
    return localStorage.getItem(ORDER_ID_KEY);
  } catch {
    return null;
  }
}

export default function OrderStatusTracker() {
  const { t } = useLanguage();
  const [order, setOrder] = useState<Order | null>(null);
  const [orderId, setOrderId] = useState<string | null>(() => getLastOrderId());
  const prevStatusRef = useRef<string | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onOrderChanged = () => setOrderId(getLastOrderId());
    const onStorage = (e: StorageEvent) => {
      if (e.key === ORDER_ID_KEY) setOrderId(e.newValue);
    };
    window.addEventListener('ours-cafe-order-changed', onOrderChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('ours-cafe-order-changed', onOrderChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!orderId) {
      setOrder(null);
      prevStatusRef.current = null;
      return;
    }

    async function fetchOrder() {
      const { data } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();
      if (!cancelled && data) {
        setOrder(data as Order);
      }
    }

    fetchOrder();

    const channel = supabase
      .channel(`order-status-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          if (!cancelled) setOrder(payload.new as Order);
        },
      )
      .subscribe();

    const interval = setInterval(fetchOrder, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  useEffect(() => {
    if (!order) return;

    const status = order.status ?? 'pending';
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;

    if (status === 'ready' && prev !== 'ready') {
      playCelebrationSound();
      try {
        navigator.vibrate?.([120, 80, 200]);
      } catch {
        // ignore
      }
    }

    if (status === 'completed' && prev !== 'completed') {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = window.setTimeout(() => setOrder(null), 3500);
    } else if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    return () => {
      if (hideTimerRef.current) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, [order]);

  if (!order) return null;

  const status = order.status ?? 'pending';
  const isTerminal = status === 'completed' || status === 'cancelled';
  const styles = STATUS_STYLES[status] ?? STATUS_STYLES.pending;
  const Icon = STATUS_ICONS[status] ?? Clock;
  const message =
    t.orderStatus[styles.msgKey as keyof typeof t.orderStatus] ?? status;
  const paymentStatus = order.payment_status ?? 'unpaid';
  const paymentBadge = PAYMENT_BADGE_CONFIG[paymentStatus];
  const showPaymentBadge = paymentStatus !== 'unpaid' && Boolean(paymentBadge);

  return (
    <AnimatePresence>
      <motion.div
        key={order.id}
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 40, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed z-[55] left-4 right-4 bottom-24 sm:left-auto sm:right-auto sm:w-80 sm:bottom-8 max-w-sm mx-auto"
      >
        <div className={`rounded-2xl border p-4 shadow-xl ${styles.bg} ${styles.border}`}>
          <div className="flex items-start gap-3">
            <motion.div
              animate={
                status === 'preparing'
                  ? { scale: [1, 1.12, 1] }
                  : status === 'ready'
                    ? { scale: [1, 1.15, 1] }
                    : { scale: 1 }
              }
              transition={
                status === 'preparing'
                  ? { duration: 1.2, repeat: Infinity, ease: 'easeInOut' }
                  : { type: 'spring', damping: 12, stiffness: 300 }
              }
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styles.bg}`}
            >
              <Icon className={`w-5 h-5 ${styles.color}`} />
            </motion.div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className={`text-sm font-bold ${styles.color}`}>
                  {t.orderStatus.title}
                </span>
                {order.table_number && (
                  <span className="px-1.5 py-0.5 rounded-md bg-white/60 dark:bg-neutral-800/60 text-[10px] font-bold text-neutral-600 dark:text-neutral-300">
                    {order.table_number}
                  </span>
                )}
                {showPaymentBadge && paymentBadge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${paymentBadge.className}`}
                  >
                    {t.payment[paymentBadge.labelKey]}
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-snug">
                {message}
              </p>

              {!isTerminal && (
                <div className="mt-2.5 h-1.5 rounded-full bg-white/50 dark:bg-neutral-700/50 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${getProgress(status)}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full ${styles.barColor}`}
                  />
                </div>
              )}

              {status === 'cancelled' && (
                <button
                  onClick={() => {
                    setOrder(null);
                    setOrderId(null);
                    try {
                      localStorage.removeItem(ORDER_ID_KEY);
                    } catch {
                      // ignore
                    }
                  }}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-error-500 text-white text-xs font-semibold hover:bg-error-600 transition-colors"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  {t.orderStatus.newOrder}
                </button>
              )}
            </div>
            <button
              onClick={() => setOrder(null)}
              className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 shrink-0"
            >
              <XCircle className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}