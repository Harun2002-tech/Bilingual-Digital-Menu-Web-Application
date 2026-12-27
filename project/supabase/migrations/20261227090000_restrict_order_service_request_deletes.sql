/*
# Remove client-side DELETE access on orders and service_requests

1. Security
- Drop the permissive DELETE policies that allowed anon/authenticated
  clients to delete any order or service request.
- Revoke the table-level DELETE privilege as defense in depth.
- No other policies or grants are changed in this step.
*/

DROP POLICY IF EXISTS "anon_delete_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_delete_service_requests" ON public.service_requests;

REVOKE DELETE ON public.orders FROM anon, authenticated;
REVOKE DELETE ON public.service_requests FROM anon, authenticated;
