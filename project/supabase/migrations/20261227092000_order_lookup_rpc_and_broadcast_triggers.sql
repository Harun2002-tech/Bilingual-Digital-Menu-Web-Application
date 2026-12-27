/*
# Add safe order lookup RPC and Realtime broadcast triggers

1. New Function
- `get_orders_by_ids(uuid[])` (SECURITY DEFINER, fixed search_path)
  - Returns only customer-safe columns for up to 50 order ids.
  - Excludes customer_name and all payment reference fields.

2. Realtime Broadcast Signals
- Broadcasts are refetch signals only; payloads are always empty `{}` and
  must never be treated as trusted data by clients.
- `orders` INSERT broadcasts an empty payload on the shared public
  `admin-live` topic (`order_insert`) so admins refetch and see new orders.
- `orders` UPDATE broadcasts an empty payload on the per-order topic
  `order:<id>` (`order_update`) so only the customer watching that order
  refetches via the RPC.
- `service_requests` INSERT/UPDATE broadcast empty payloads on `admin-live`
  (`request_insert` / `request_update`) with no ids, so admins refetch via
  the admin API.
*/

CREATE OR REPLACE FUNCTION public.get_orders_by_ids(p_order_ids uuid[])
RETURNS TABLE (
  id uuid,
  items_json jsonb,
  total_price numeric,
  status text,
  payment_status text,
  table_number text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_order_ids IS NULL
    OR cardinality(p_order_ids) = 0
    OR cardinality(p_order_ids) > 50 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    o.id,
    o.items_json,
    o.total_price,
    o.status,
    o.payment_status,
    o.table_number,
    o.created_at
  FROM public.orders AS o
  WHERE o.id = ANY(p_order_ids)
  ORDER BY o.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_orders_by_ids(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_orders_by_ids(uuid[]) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.broadcast_order_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM realtime.send(
      '{}'::jsonb,
      'order_insert',
      'admin-live',
      false
    );
  ELSIF TG_OP = 'UPDATE' THEN
    PERFORM realtime.send(
      '{}'::jsonb,
      'order_update',
      'order:' || NEW.id::text,
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.broadcast_order_status() FROM PUBLIC;

DROP TRIGGER IF EXISTS orders_broadcast_status ON public.orders;
CREATE TRIGGER orders_broadcast_status
AFTER INSERT OR UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.broadcast_order_status();

CREATE OR REPLACE FUNCTION public.broadcast_service_request_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM realtime.send(
      '{}'::jsonb,
      'request_insert',
      'admin-live',
      false
    );
  ELSIF TG_OP = 'UPDATE' THEN
    PERFORM realtime.send(
      '{}'::jsonb,
      'request_update',
      'admin-live',
      false
    );
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.broadcast_service_request_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS service_requests_broadcast ON public.service_requests;
CREATE TRIGGER service_requests_broadcast
AFTER INSERT OR UPDATE ON public.service_requests
FOR EACH ROW
EXECUTE FUNCTION public.broadcast_service_request_change();
