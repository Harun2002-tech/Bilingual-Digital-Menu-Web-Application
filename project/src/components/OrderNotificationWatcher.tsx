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
import type { Order } from '@/types';

export default function OrderNotificationWatcher() {
  const { addNotification } = useNotifications();
  const [orderId, setOrderId] = useState<string | null>(() => getLastOrderId());

  useEffect(() => {
    const onOrderChanged = () => {
      const next = getLastOrderId();
      if (next) seedObservedOrderIfMissing(next);
      setOrderId(next);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ORDER_ID_KEY) return;
      if (event.newValue) seedObservedOrderIfMissing(event.newValue);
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
    (order: Order) => {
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
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .maybeSingle();
      if (!cancelled && !error && data) {
        applyOrder(data as Order);
      }
    }

    fetchOrder();

    const channel = supabase
      .channel(`order-notifications-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          if (!cancelled && payload.new) {
            applyOrder(payload.new as Order);
          }
        },
      )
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
