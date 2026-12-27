import { handlePreflight, jsonResponse } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabase.ts';
import { asRecord, asString } from '../_shared/util.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ORDER_TRANSITIONS: Record<string, string[]> = {
  pending: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['completed'],
};

const REQUEST_TRANSITIONS: Record<string, string[]> = {
  pending: ['served'],
};

const MENU_CATEGORIES = new Set([
  'breakfast', 'juice', 'cake', 'mouqeta', 'sandwich',
  'burgers', 'club_sandwich', 'pizza', 'shiro', 'rice', 'salad',
  'fish', 'pasta', 'fruit_mix', 'cold_drinks', 'coffee', 'hot_drinks',
]);
const MENU_DIETS = new Set(['all', 'fasting', 'non_fasting']);
const MENU_FIELDS = new Set([
  'name_en', 'name_am', 'description_en', 'description_am', 'price',
  'category', 'image_url', 'diet', 'is_special', 'is_available',
  'badge_en', 'badge_am',
]);
const MENU_REQUIRED_FIELDS = [
  'name_en', 'name_am', 'description_en', 'description_am',
  'price', 'category', 'image_url',
] as const;
const NAME_MAX = 120;
const DESCRIPTION_MAX = 2000;
const IMAGE_URL_MAX = 1000;
const BADGE_MAX = 80;
const PRICE_MAX = 1000000;

class MenuValidationError extends Error {}

function requireMenuText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== 'string') {
    throw new MenuValidationError(`${field} must be a string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) throw new MenuValidationError(`${field} is required.`);
  if (trimmed.length > maxLength) {
    throw new MenuValidationError(`${field} must be at most ${maxLength} characters.`);
  }
  if (trimmed.includes('\u0000')) {
    throw new MenuValidationError(`${field} is invalid.`);
  }
  return trimmed;
}

function parseOptionalMenuText(value: unknown, field: string, maxLength: number): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') {
    throw new MenuValidationError(`${field} must be a string or null.`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    throw new MenuValidationError(`${field} must be at most ${maxLength} characters.`);
  }
  if (trimmed.includes('\u0000')) {
    throw new MenuValidationError(`${field} is invalid.`);
  }
  return trimmed;
}

function parseMenuPrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new MenuValidationError('price must be a valid number.');
  }
  if (value <= 0 || value > PRICE_MAX) {
    throw new MenuValidationError(`price must be greater than 0 and at most ${PRICE_MAX}.`);
  }
  const cents = Math.round(value * 100);
  if (Math.abs(value * 100 - cents) > 1e-6) {
    throw new MenuValidationError('price can have at most 2 decimal places.');
  }
  return cents / 100;
}

function parseMenuUrl(value: unknown): string {
  const text = requireMenuText(value, 'image_url', IMAGE_URL_MAX);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new MenuValidationError('image_url must be a valid http(s) URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new MenuValidationError('image_url must be a valid http(s) URL.');
  }
  return text;
}

function parseMenuBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') {
    throw new MenuValidationError(`${field} must be true or false.`);
  }
  return value;
}

function parseMenuEnum(value: unknown, field: string, allowed: Set<string>): string {
  if (typeof value !== 'string' || !allowed.has(value)) {
    throw new MenuValidationError(`${field} is invalid.`);
  }
  return value;
}

function parseMenuMutation(
  body: Record<string, unknown>,
  isCreate: boolean,
): Record<string, unknown> {
  for (const key of Object.keys(body)) {
    if (key === 'action') continue;
    if (!isCreate && key === 'id') continue;
    if (!MENU_FIELDS.has(key)) {
      throw new MenuValidationError(`Unknown or immutable field: ${key}.`);
    }
  }

  const has = (field: string) => Object.prototype.hasOwnProperty.call(body, field);

  if (isCreate) {
    for (const field of MENU_REQUIRED_FIELDS) {
      if (!has(field)) throw new MenuValidationError(`${field} is required.`);
    }
  } else if (!Object.keys(body).some((key) => key !== 'action' && key !== 'id')) {
    throw new MenuValidationError('No fields to update.');
  }

  const patch: Record<string, unknown> = {};

  if (isCreate || has('name_en')) patch.name_en = requireMenuText(body.name_en, 'name_en', NAME_MAX);
  if (isCreate || has('name_am')) patch.name_am = requireMenuText(body.name_am, 'name_am', NAME_MAX);
  if (isCreate || has('description_en')) {
    patch.description_en = requireMenuText(body.description_en, 'description_en', DESCRIPTION_MAX);
  }
  if (isCreate || has('description_am')) {
    patch.description_am = requireMenuText(body.description_am, 'description_am', DESCRIPTION_MAX);
  }
  if (isCreate || has('price')) patch.price = parseMenuPrice(body.price);
  if (isCreate || has('category')) {
    patch.category = parseMenuEnum(body.category, 'category', MENU_CATEGORIES);
  }
  if (isCreate || has('image_url')) patch.image_url = parseMenuUrl(body.image_url);

  if (isCreate) {
    patch.diet = has('diet') ? parseMenuEnum(body.diet, 'diet', MENU_DIETS) : 'all';
    patch.is_special = has('is_special') ? parseMenuBoolean(body.is_special, 'is_special') : false;
    patch.is_available = has('is_available')
      ? parseMenuBoolean(body.is_available, 'is_available')
      : true;
    patch.badge_en = has('badge_en')
      ? parseOptionalMenuText(body.badge_en, 'badge_en', BADGE_MAX)
      : null;
    patch.badge_am = has('badge_am')
      ? parseOptionalMenuText(body.badge_am, 'badge_am', BADGE_MAX)
      : null;
  } else {
    if (has('diet')) patch.diet = parseMenuEnum(body.diet, 'diet', MENU_DIETS);
    if (has('is_special')) patch.is_special = parseMenuBoolean(body.is_special, 'is_special');
    if (has('is_available')) patch.is_available = parseMenuBoolean(body.is_available, 'is_available');
    if (has('badge_en')) patch.badge_en = parseOptionalMenuText(body.badge_en, 'badge_en', BADGE_MAX);
    if (has('badge_am')) patch.badge_am = parseOptionalMenuText(body.badge_am, 'badge_am', BADGE_MAX);
  }

  return patch;
}

Deno.serve(async (req) => {
  const preflight = handlePreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    body = asRecord(JSON.parse(raw)) ?? {};
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const admin = createAdminClient();

  let userId: string;
  try {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      return jsonResponse({ error: 'Unauthorized.' }, 401);
    }
    userId = data.user.id;
  } catch {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  try {
    const { data: adminRow, error: adminError } = await admin
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (adminError) {
      console.error('admin-api: admin lookup failed', adminError.message);
      return jsonResponse({ error: 'Unable to verify admin access.' }, 500);
    }
    if (!adminRow) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }
  } catch (error) {
    console.error('admin-api: admin lookup failed', error);
    return jsonResponse({ error: 'Unable to verify admin access.' }, 500);
  }

  const action = asString(body.action);

  if (action === 'me') {
    return jsonResponse({ admin: true, user_id: userId });
  }

  if (action === 'list_menu') {
    try {
      const { data, error } = await admin
        .from('menu_items')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) {
        console.error('admin-api: menu list failed', error.message);
        return jsonResponse({ error: 'Unable to load menu items.' }, 500);
      }

      return jsonResponse({ items: data ?? [] });
    } catch (error) {
      console.error('admin-api: menu list failed', error);
      return jsonResponse({ error: 'Unable to load menu items.' }, 500);
    }
  }

  if (action === 'create_menu_item') {
    let fields: Record<string, unknown>;
    try {
      fields = parseMenuMutation(body, true);
    } catch (error) {
      if (error instanceof MenuValidationError) {
        return jsonResponse({ error: error.message }, 400);
      }
      throw error;
    }

    try {
      const { data, error } = await admin
        .from('menu_items')
        .insert(fields)
        .select('*')
        .single();

      if (error || !data) {
        console.error('admin-api: menu create failed', error?.message);
        return jsonResponse({ error: 'Unable to create menu item.' }, 500);
      }

      return jsonResponse({ item: data });
    } catch (error) {
      console.error('admin-api: menu create failed', error);
      return jsonResponse({ error: 'Unable to create menu item.' }, 500);
    }
  }

  if (action === 'update_menu_item') {
    const id = asString(body.id) ?? '';
    if (!UUID_RE.test(id)) {
      return jsonResponse({ error: 'A valid menu item id is required.' }, 400);
    }

    let fields: Record<string, unknown>;
    try {
      fields = parseMenuMutation(body, false);
    } catch (error) {
      if (error instanceof MenuValidationError) {
        return jsonResponse({ error: error.message }, 400);
      }
      throw error;
    }

    try {
      const { data, error } = await admin
        .from('menu_items')
        .update(fields)
        .eq('id', id)
        .select('*');

      if (error) {
        console.error('admin-api: menu update failed', error.message);
        return jsonResponse({ error: 'Unable to update menu item.' }, 500);
      }
      if (!data || data.length === 0) {
        return jsonResponse({ error: 'Menu item not found.' }, 404);
      }

      return jsonResponse({ item: data[0] });
    } catch (error) {
      console.error('admin-api: menu update failed', error);
      return jsonResponse({ error: 'Unable to update menu item.' }, 500);
    }
  }

  if (action === 'delete_menu_item') {
    const id = asString(body.id) ?? '';
    if (!UUID_RE.test(id)) {
      return jsonResponse({ error: 'A valid menu item id is required.' }, 400);
    }

    try {
      const { data, error } = await admin
        .from('menu_items')
        .delete()
        .eq('id', id)
        .select('id');

      if (error) {
        console.error('admin-api: menu delete failed', error.message);
        return jsonResponse({ error: 'Unable to delete menu item.' }, 500);
      }
      if (!data || data.length === 0) {
        return jsonResponse({ error: 'Menu item not found.' }, 404);
      }

      return jsonResponse({ ok: true });
    } catch (error) {
      console.error('admin-api: menu delete failed', error);
      return jsonResponse({ error: 'Unable to delete menu item.' }, 500);
    }
  }

  if (action === 'list') {
    try {
      const [ordersRes, requestsRes] = await Promise.all([
        admin
          .from('orders')
          .select(
            'id, customer_name, table_number, items_json, total_price, status, payment_status, created_at',
          )
          .order('created_at', { ascending: false })
          .limit(50),
        admin
          .from('service_requests')
          .select('id, request_type, table_number, status, created_at')
          .eq('status', 'pending')
          .order('created_at', { ascending: false })
          .limit(50),
      ]);

      if (ordersRes.error) {
        console.error('admin-api: orders list failed', ordersRes.error.message);
        return jsonResponse({ error: 'Unable to load orders.' }, 500);
      }
      if (requestsRes.error) {
        console.error('admin-api: requests list failed', requestsRes.error.message);
        return jsonResponse({ error: 'Unable to load service requests.' }, 500);
      }

      return jsonResponse({
        orders: ordersRes.data ?? [],
        requests: requestsRes.data ?? [],
      });
    } catch (error) {
      console.error('admin-api: list failed', error);
      return jsonResponse({ error: 'Unable to load dashboard data.' }, 500);
    }
  }

  if (action === 'update_order_status') {
    const id = asString(body.id) ?? '';
    const status = asString(body.status) ?? '';
    if (!UUID_RE.test(id) || !status) {
      return jsonResponse({ error: 'A valid order id and status are required.' }, 400);
    }

    try {
      const { data: current, error: readError } = await admin
        .from('orders')
        .select('status')
        .eq('id', id)
        .maybeSingle();

      if (readError) {
        console.error('admin-api: order lookup failed', readError.message);
        return jsonResponse({ error: 'Unable to update order.' }, 500);
      }
      if (!current) {
        return jsonResponse({ error: 'Order not found.' }, 404);
      }

      const allowed = ORDER_TRANSITIONS[current.status as string] ?? [];
      if (!allowed.includes(status)) {
        return jsonResponse({ error: 'Invalid status transition.' }, 409);
      }

      const { error: updateError } = await admin
        .from('orders')
        .update({ status })
        .eq('id', id);

      if (updateError) {
        console.error('admin-api: order update failed', updateError.message);
        return jsonResponse({ error: 'Unable to update order.' }, 500);
      }

      return jsonResponse({ ok: true });
    } catch (error) {
      console.error('admin-api: order update failed', error);
      return jsonResponse({ error: 'Unable to update order.' }, 500);
    }
  }

  if (action === 'update_request_status') {
    const id = asString(body.id) ?? '';
    const status = asString(body.status) ?? '';
    if (!UUID_RE.test(id) || !status) {
      return jsonResponse({ error: 'A valid request id and status are required.' }, 400);
    }

    try {
      const { data: current, error: readError } = await admin
        .from('service_requests')
        .select('status')
        .eq('id', id)
        .maybeSingle();

      if (readError) {
        console.error('admin-api: request lookup failed', readError.message);
        return jsonResponse({ error: 'Unable to update service request.' }, 500);
      }
      if (!current) {
        return jsonResponse({ error: 'Service request not found.' }, 404);
      }

      const allowed = REQUEST_TRANSITIONS[current.status as string] ?? [];
      if (!allowed.includes(status)) {
        return jsonResponse({ error: 'Invalid status transition.' }, 409);
      }

      const { error: updateError } = await admin
        .from('service_requests')
        .update({ status })
        .eq('id', id);

      if (updateError) {
        console.error('admin-api: request update failed', updateError.message);
        return jsonResponse({ error: 'Unable to update service request.' }, 500);
      }

      return jsonResponse({ ok: true });
    } catch (error) {
      console.error('admin-api: request update failed', error);
      return jsonResponse({ error: 'Unable to update service request.' }, 500);
    }
  }

  return jsonResponse({ error: 'Unknown action.' }, 400);
});
