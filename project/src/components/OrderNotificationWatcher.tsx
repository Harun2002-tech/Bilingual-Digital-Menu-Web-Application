import { useCallback, useEffect, useState } from 'react';
import { useNotifications } from '@/contexts/NotificationsContext';
import { supabase } from '@/lib/supabase';
import {
  ORDER_ID_KEY,
  getLastOrderId,
  readObservedOrders,
  seedObservedOrderIfMissing,
  writeObservedOrders,
  type OrderNotificationStatus,
} from '@/lib/orderNotifications';
import { rememberOrderId } from '@/lib/orderHistory';
import type { Order } from '@/types';

type OrderState = Pick<Order, 'id' | 'status' | 'payment_status'>;

export default function OrderNotificationWatcher() {
  const { addNotification } = useNotifications();
  const [orderId, setOrderId] = useState<string | null>(() => getLastOrderId());

  useEffect(() => {
    const initial = getLastOrderId();
    if (initial) {
      rememberOrderId(initial);
      seedObservedOrderIfMissing(initial);
    }

    const onOrderChanged = () => {
      const next = getLastOrderId();
      if (next) {
        rememberOrderId(next);
        seedObservedOrderIfMissing(next);
      }
      setOrderId(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ORDER_ID_KEY) return;
      if (event.newValue) {
        rememberOrderId(event.newValue);
        seedObservedOrderIfMissing(event.newValue);
      }
      setOrderId(event.newValue);
    };

    window.addEventListener('ours-cafe-order-changed', onOrderChanged);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('ours-cafe-order-changed', onOrderChanged);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const applyOrder = useCallback(
    (order: OrderState) => {
      const currentStatus = order.status ?? 'pending';
      const currentPaymentStatus = order.payment_status ?? 'unpaid';
      const observed = readObservedOrders();
      const previous = observed[order.id];

      if (!previous) {
        observed[order.id] = {
          status: currentStatus,
          payment_status: currentPaymentStatus,
        };
        writeObservedOrders(observed);
        return;
      }

      const transitions: OrderNotificationStatus[] = [];
      if (currentPaymentStatus === 'paid' && previous.payment_status !== 'paid') {
        transitions.push('paid');
      }
      if (currentStatus !== previous.status) {
        if (currentStatus === 'preparing') transitions.push('preparing');
        else if (currentStatus === 'ready') transitions.push('ready');
        else if (currentStatus === 'completed') transitions.push('delivered');
      }

      observed[order.id] = {
        status: currentStatus,
        payment_status: currentPaymentStatus,
      };
      writeObservedOrders(observed);

      for (const status of transitions) {
        addNotification(order.id, status);
      }
    },
    [addNotification],
  );

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    async function fetchOrder() {
      const { data, error } = await supabase.rpc('get_orders_by_ids', {
        p_order_ids: [orderId],
      });
      if (!cancelled && !error && Array.isArray(data) && data.length > 0) {
        applyOrder(data[0] as OrderState);
      }
    }

    void fetchOrder();

    const channel = supabase
      .channel(`order:${orderId}`)
      .on('broadcast', { event: 'order_update' }, () => {
        if (!cancelled) void fetchOrder();
      })
      .subscribe();

    const interval = window.setInterval(fetchOrder, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [orderId, applyOrder]);

  return null;
}
