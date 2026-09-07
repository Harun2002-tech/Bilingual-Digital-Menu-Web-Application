/*
# Enable Realtime for service_requests and orders

Enables Supabase Realtime (postgres_changes) so the Admin Dashboard receives
new service requests instantly (with notification sound/badge) and the customer
app can later opt into live order status updates.

Note: Requires Realtime to be enabled in the Supabase project. If the
`supabase_realtime` publication is missing, run this from the SQL editor:
  ALTER PUBLICATION supabase_realtime ADD TABLE service_requests;
  ALTER PUBLICATION supabase_realtime ADD TABLE orders;
*/

ALTER PUBLICATION supabase_realtime ADD TABLE service_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE orders;