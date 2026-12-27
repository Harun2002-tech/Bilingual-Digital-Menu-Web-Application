import { handlePreflight, jsonResponse } from '../_shared/cors.ts';
import { createAdminClient, getSupabaseUrl } from '../_shared/supabase.ts';
import {
  ChapaApiError,
  createChapaReference,
  formatChapaResponseMessage,
  initializeChapaPayment,
} from '../_shared/chapa.ts';
import {
  asRecord,
  asString,
  isValidEmail,
  normalizePhone,
  roundMoney,
} from '../_shared/util.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TABLE_RE = /^[A-Za-z0-9 _.-]{1,20}$/;

interface MenuRow {
  id: string;
  name_en: string;
  name_am: string;
  price: number | string;
  image_url: string;
  is_available: boolean | null;
}

interface OrderItemSnapshot {
  menu_item_id: string;
  name_en: string;
  name_am: string;
  price: number;
  quantity: number;
  image_url: string;
}

function resolveOrigin(req: Request): string {
  const fallback = (Deno.env.get('APP_URL') ?? 'https://Harun2002-tech.github.io').trim();
  const candidate = req.headers.get('origin') ?? fallback;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // use fallback below
  }
  return new URL(fallback).origin;
}

function buildReturnUrl(origin: string, returnPath: unknown, reference: string): string {
  const rawPath = asString(returnPath)?.trim() ?? '/';
  const safePath =
    rawPath.startsWith('/') && !rawPath.startsWith('//') ? rawPath : '/';
  const url = new URL(safePath, origin);
  url.searchParams.set('tx_ref', reference);
  return url.toString();
}

function parseCartItems(
  rawItems: unknown,
): { ok: true; items: Array<{ id: string; quantity: number }> } | { ok: false; error: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Your cart is empty.' };
  }
  if (rawItems.length > 50) {
    return { ok: false, error: 'Your cart has too many items.' };
  }

  const merged = new Map<string, number>();

  for (const entry of rawItems) {
    const record = asRecord(entry);
    if (!record) return { ok: false, error: 'Invalid cart item.' };

    const id = asString(record.id) ?? asString(record.menu_item_id);
    if (!id || !UUID_RE.test(id)) {
      return { ok: false, error: 'Invalid cart item.' };
    }

    const quantity = Number(record.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return { ok: false, error: 'Invalid item quantity.' };
    }

    const nextQuantity = (merged.get(id) ?? 0) + quantity;
    if (nextQuantity > 99) {
      return { ok: false, error: 'Invalid item quantity.' };
    }
    merged.set(id, nextQuantity);
  }

  if (merged.size > 50) {
    return { ok: false, error: 'Your cart has too many items.' };
  }

  return {
    ok: true,
    items: Array.from(merged.entries()).map(([id, quantity]) => ({ id, quantity })),
  };
}

Deno.serve(async (req) => {
  const preflight = handlePreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    body = asRecord(JSON.parse(raw)) ?? {};
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const cart = parseCartItems(body.items);
  if (!cart.ok) {
    return jsonResponse({ error: cart.error }, 400);
  }

  const customer = asRecord(body.customer) ?? {};
  const rawName =
    asString(body.customer_name) ??
    asString(customer.name) ??
    [asString(customer.first_name), asString(customer.last_name)]
      .filter(Boolean)
      .join(' ');
  const name = (rawName ?? '').replace(/\s+/g, ' ').trim();
  if (!name || name.length > 100) {
    return jsonResponse({ error: 'Please enter your full name.' }, 400);
  }

  const email =
    (asString(body.customer_email) ?? asString(customer.email) ?? '').trim().toLowerCase();
  if (!email || !isValidEmail(email)) {
    return jsonResponse({ error: 'Please enter a valid email address.' }, 400);
  }

  const rawPhone =
    asString(body.customer_phone) ??
    asString(customer.phone) ??
    asString(customer.phone_number) ??
    '';
  let phone: string | undefined;
  if (rawPhone.trim()) {
    const normalized = normalizePhone(rawPhone);
    if (!normalized) {
      return jsonResponse({ error: 'Please enter a valid phone number.' }, 400);
    }
    phone = normalized;
  }

  let tableNumber: string | null = null;
  if (body.table_number !== null && body.table_number !== undefined && body.table_number !== '') {
    const rawTable = asString(body.table_number)?.trim() ?? '';
    if (!rawTable || !TABLE_RE.test(rawTable)) {
      return jsonResponse({ error: 'Invalid table number.' }, 400);
    }
    tableNumber = rawTable;
  }

  const lang = asString(body.lang) === 'am' ? 'am' : 'en';
  const reference = createChapaReference();
  const origin = resolveOrigin(req);
  const returnUrl = buildReturnUrl(origin, body.return_path, reference);
  const callbackUrl =
    Deno.env.get('CHAPA_WEBHOOK_URL')?.trim() ||
    `${getSupabaseUrl()}/functions/v1/chapa-webhook`;

  const nameParts = name.split(' ');
  const firstName = nameParts[0].slice(0, 50);
  const lastName = (nameParts.slice(1).join(' ') || nameParts[0]).slice(0, 50);

  try {
    const admin = createAdminClient();
    const ids = cart.items.map((item) => item.id);

    const { data: menuData, error: menuError } = await admin
      .from('menu_items')
      .select('id, name_en, name_am, price, image_url, is_available')
      .in('id', ids);

    if (menuError) {
      console.error('chapa-initialize: menu lookup failed', menuError.message);
      return jsonResponse({ error: 'Unable to validate your cart right now.' }, 500);
    }

    const menuById = new Map<string, MenuRow>();
    for (const row of (menuData ?? []) as MenuRow[]) {
      menuById.set(row.id, row);
    }

    const orderItems: OrderItemSnapshot[] = [];
    let total = 0;

    for (const cartItem of cart.items) {
      const menuItem = menuById.get(cartItem.id);
      if (!menuItem || menuItem.is_available === false) {
        return jsonResponse(
          { error: 'One or more items in your cart are no longer available.' },
          409,
        );
      }

      const price = Number(menuItem.price);
      if (!Number.isFinite(price) || price < 0) {
        console.error('chapa-initialize: invalid menu price for', cartItem.id);
        return jsonResponse({ error: 'Unable to calculate your order total.' }, 500);
      }

      total = roundMoney(total + price * cartItem.quantity);
      orderItems.push({
        menu_item_id: menuItem.id,
        name_en: menuItem.name_en,
        name_am: menuItem.name_am,
        price,
        quantity: cartItem.quantity,
        image_url: menuItem.image_url,
      });
    }

    if (orderItems.length === 0 || total <= 0) {
      return jsonResponse({ error: 'Your order total is invalid.' }, 400);
    }

    const { data: orderData, error: insertError } = await admin
      .from('orders')
      .insert({
        customer_name: name,
        table_number: tableNumber,
        items_json: orderItems,
        total_price: total,
        status: 'pending',
        payment_status: 'pending',
        payment_provider: 'chapa',
        tx_ref: reference,
      })
      .select('id')
      .single();

    if (insertError || !orderData) {
      console.error('chapa-initialize: order insert failed', insertError?.message);
      return jsonResponse({ error: 'Unable to create your order right now.' }, 500);
    }

    const orderId = orderData.id as string;
    const itemCount = orderItems.reduce((sum, item) => sum + item.quantity, 0);
    const title = lang === 'am' ? 'የአወርስ ካፌ ትዕዛዝ' : 'Ours Cafe Order';
    const description = [
      `Order ${orderId.slice(0, 8)}`,
      `${itemCount} item${itemCount === 1 ? '' : 's'}`,
      tableNumber ? `Table ${tableNumber}` : null,
    ]
      .filter(Boolean)
      .join(' - ');

    try {
      const result = await initializeChapaPayment({
        amount: total,
        reference,
        email,
        firstName,
        lastName,
        phone,
        callbackUrl,
        returnUrl,
        title,
        description,
        meta: {
          order_id: orderId,
          table_number: tableNumber,
        },
      });

      return jsonResponse({
        checkout_url: result.checkoutUrl,
        tx_ref: reference,
        order_id: orderId,
      });
    } catch (initError) {
      await admin.from('orders').delete().eq('id', orderId);
      if (initError instanceof ChapaApiError) {
        console.error(
          'chapa-initialize: Chapa rejected initialization',
          initError.status,
          formatChapaResponseMessage(initError.payload),
        );
      } else {
        console.error(
          'chapa-initialize: Chapa request failed',
          initError instanceof Error ? initError.message : 'Unknown error',
        );
      }
      return jsonResponse(
        { error: 'Unable to start Chapa checkout. Please try again.' },
        502,
      );
    }
  } catch (error) {
    console.error('chapa-initialize: unexpected error', error);
    return jsonResponse({ error: 'Unable to start payment right now.' }, 500);
  }
});
