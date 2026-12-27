export const ORDER_ID_KEY = 'ours_cafe_last_order_id';
export const NOTIFICATIONS_KEY = 'ours_cafe_notifications_v1';
export const NOTIFIED_KEYS_KEY = 'ours_cafe_notified_keys_v1';
export const OBSERVED_ORDERS_KEY = 'ours_cafe_order_observed_v1';

export type OrderNotificationStatus = 'paid' | 'preparing' | 'ready' | 'delivered';

export interface OrderNotification {
  id: string;
  orderId: string;
  status: OrderNotificationStatus;
  createdAt: number;
  read: boolean;
}

export interface ObservedOrderState {
  status: string;
  payment_status: string;
}

const STATUSES: OrderNotificationStatus[] = ['paid', 'preparing', 'ready', 'delivered'];

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage failures
  }
}

function isNotificationStatus(value: unknown): value is OrderNotificationStatus {
  return typeof value === 'string' && (STATUSES as string[]).includes(value);
}

export function getLastOrderId(): string | null {
  try {
    return localStorage.getItem(ORDER_ID_KEY) || null;
  } catch {
    return null;
  }
}

export function readNotifications(): OrderNotification[] {
  const raw = readJson(NOTIFICATIONS_KEY);
  if (!Array.isArray(raw)) return [];

  const result: OrderNotification[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (
      typeof record.id !== 'string' ||
      typeof record.orderId !== 'string' ||
      !isNotificationStatus(record.status) ||
      typeof record.createdAt !== 'number' ||
      typeof record.read !== 'boolean'
    ) {
      continue;
    }
    result.push({
      id: record.id,
      orderId: record.orderId,
      status: record.status,
      createdAt: record.createdAt,
      read: record.read,
    });
  }
  return result;
}

export function writeNotifications(list: OrderNotification[]): void {
  writeJson(NOTIFICATIONS_KEY, list);
}

export function readNotifiedKeys(): Record<string, number> {
  const raw = readJson(NOTIFIED_KEYS_KEY);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value)) result[key] = value;
  }
  return result;
}

export function hasNotifiedStatus(orderId: string, status: OrderNotificationStatus): boolean {
  return Object.prototype.hasOwnProperty.call(readNotifiedKeys(), `${orderId}:${status}`);
}

export function markStatusNotified(orderId: string, status: OrderNotificationStatus): void {
  const keys = readNotifiedKeys();
  keys[`${orderId}:${status}`] = Date.now();
  const entries = Object.entries(keys)
    .sort((a, b) => a[1] - b[1])
    .slice(-500);
  writeJson(NOTIFIED_KEYS_KEY, Object.fromEntries(entries));
}

export function readObservedOrders(): Record<string, ObservedOrderState> {
  const raw = readJson(OBSERVED_ORDERS_KEY);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};

  const result: Record<string, ObservedOrderState> = {};
  for (const [orderId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const record = value as Record<string, unknown>;
    if (typeof record.status !== 'string' || typeof record.payment_status !== 'string') continue;
    result[orderId] = { status: record.status, payment_status: record.payment_status };
  }
  return result;
}

export function writeObservedOrders(observed: Record<string, ObservedOrderState>): void {
  const entries = Object.entries(observed).slice(-50);
  writeJson(OBSERVED_ORDERS_KEY, Object.fromEntries(entries));
}

export function seedObservedOrderIfMissing(orderId: string): void {
  const observed = readObservedOrders();
  if (observed[orderId]) return;
  observed[orderId] = { status: 'pending', payment_status: 'unpaid' };
  writeObservedOrders(observed);
}
