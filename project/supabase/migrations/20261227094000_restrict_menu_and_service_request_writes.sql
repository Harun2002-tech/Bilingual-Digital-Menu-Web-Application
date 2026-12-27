/*
# Restrict menu writes and Call Waiter inserts

1. menu_items
- Revoke all table privileges from anon and authenticated, then grant ONLY
  SELECT so the public menu remains readable while all menu writes go through
  the admin-api Edge Function using the service role.

2. service_requests
- Keep Call Waiter INSERT but limit direct column grants to request_type and
  table_number.
- Ensure status defaults to 'pending' and enforce pending status, allowed
  request types, and a safe table number in the INSERT policy.

Service role and SECURITY DEFINER functions are unaffected.
*/

REVOKE ALL PRIVILEGES ON TABLE public.menu_items FROM anon, authenticated;
GRANT SELECT ON TABLE public.menu_items TO anon, authenticated;

ALTER TABLE public.service_requests
  ALTER COLUMN status SET DEFAULT 'pending';

REVOKE INSERT ON TABLE public.service_requests FROM anon, authenticated;
GRANT INSERT (request_type, table_number)
  ON TABLE public.service_requests TO anon, authenticated;

DROP POLICY IF EXISTS "anon_insert_service_requests" ON public.service_requests;
CREATE POLICY "anon_insert_service_requests" ON public.service_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status = 'pending'
    AND request_type IN ('call_waiter', 'water', 'utensils', 'clean_table')
    AND (table_number IS NULL OR table_number ~ '^[A-Za-z0-9 _.-]{1,20}$')
  );
