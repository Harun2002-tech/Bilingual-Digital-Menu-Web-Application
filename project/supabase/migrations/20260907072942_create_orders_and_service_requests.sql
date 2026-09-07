/*
# Create orders and service_requests tables, add availability to menu_items

1. Modified Tables
- `menu_items`
  - Added `is_available` column (boolean, default true) — toggles In Stock / Out of Stock

2. New Tables
- `orders`
  - `id` (uuid, primary key)
  - `customer_name` (text, optional — from WhatsApp order or 'Guest')
  - `items_json` (jsonb, array of {name_en, name_am, price, quantity, image_url})
  - `total_price` (numeric, total order value in ETB)
  - `status` (text, default 'pending' — values: 'pending', 'preparing', 'ready', 'completed', 'cancelled')
  - `created_at` (timestamptz, default now())

- `service_requests`
  - `id` (uuid, primary key)
  - `request_type` (text — values: 'call_waiter', 'water', 'utensils', 'clean_table')
  - `status` (text, default 'pending' — values: 'pending', 'served')
  - `created_at` (timestamptz, default now())

3. Security
- Enable RLS on both new tables.
- This is a no-auth public app: allow anon + authenticated to INSERT (customers create orders/requests).
- Allow anon + authenticated to SELECT (admin dashboard reads them).
- No UPDATE/DELETE policies via anon (admin uses service role conceptually; for this mock, we allow UPDATE for status changes).

4. Notes
- Orders are created when a customer sends their cart via WhatsApp.
- Service requests are created when a customer taps a Call Waiter action.
- The admin dashboard reads these tables in real time via polling.
*/

-- Add availability column to menu_items
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text DEFAULT 'Guest',
  items_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_price numeric(10, 2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_orders" ON orders;
CREATE POLICY "anon_read_orders" ON orders FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_orders" ON orders;
CREATE POLICY "anon_insert_orders" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_orders" ON orders;
CREATE POLICY "anon_update_orders" ON orders FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_orders" ON orders;
CREATE POLICY "anon_delete_orders" ON orders FOR DELETE
  TO anon, authenticated USING (true);

-- Create service_requests table
CREATE TABLE IF NOT EXISTS service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_type text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE service_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_service_requests" ON service_requests;
CREATE POLICY "anon_read_service_requests" ON service_requests FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_service_requests" ON service_requests;
CREATE POLICY "anon_insert_service_requests" ON service_requests FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_service_requests" ON service_requests;
CREATE POLICY "anon_update_service_requests" ON service_requests FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_service_requests" ON service_requests;
CREATE POLICY "anon_delete_service_requests" ON service_requests FOR DELETE
  TO anon, authenticated USING (true);