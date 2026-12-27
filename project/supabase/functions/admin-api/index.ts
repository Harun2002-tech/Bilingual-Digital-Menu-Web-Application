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
