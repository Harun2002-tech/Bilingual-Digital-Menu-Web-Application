export const ORDER_IDS_KEY = 'ours_cafe_order_ids_v1';
export const ORDER_IDS_EVENT = 'ours-cafe-orders-changed';

const MAX_ORDER_IDS = 50;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readOrderIds(): string[] {
  try {
    const raw = localStorage.getItem(ORDER_IDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const result: string[] = [];
    const seen = new Set<string>();
    for (const value of parsed) {
      if (typeof value !== 'string' || !UUID_RE.test(value) || seen.has(value)) continue;
      seen.add(value);
      result.push(value);
      if (result.length >= MAX_ORDER_IDS) break;
    }
    return result;
  } catch {
    return [];
  }
}

function writeOrderIds(ids: string[]): void {
  try {
    localStorage.setItem(ORDER_IDS_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage failures
  }
}

export function rememberOrderId(orderId: string): void {
  if (!UUID_RE.test(orderId)) return;
  const current = readOrderIds();
  const next = [orderId, ...current.filter((id) => id !== orderId)].slice(0, MAX_ORDER_IDS);
  const changed = next.length !== current.length || next.some((id, index) => id !== current[index]);
  if (!changed) return;
  writeOrderIds(next);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ORDER_IDS_EVENT));
  }
}
