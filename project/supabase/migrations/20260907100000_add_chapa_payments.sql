/*
# Add Chapa payment fields to orders

1. Modified Tables
- `orders`
  - `payment_status` (text, default 'unpaid') — one of: unpaid, pending, paid, failed, cancelled
  - `payment_provider` (text, nullable) — e.g. 'chapa'
  - `payment_method` (text, nullable) — method reported by the provider (e.g. 'telebirr')
  - `tx_ref` (text, nullable, unique) — merchant reference sent to Chapa
  - `chapa_reference` (text, nullable) — Chapa's own payment reference
  - `paid_at` (timestamptz, nullable) — set only after server-side verification

2. Security
- Payment fields are written only by Edge Functions using the secret key
  (which bypasses RLS). Browser clients may still create orders and update
  the kitchen status, but cannot mark an order as paid.
- Revoke table-level INSERT/UPDATE from anon/authenticated and grant only the
  non-payment columns back, keeping existing customer/admin flows working.
*/

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS payment_provider text,
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS tx_ref text,
  ADD COLUMN IF NOT EXISTS chapa_reference text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;

ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_payment_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('unpaid', 'pending', 'paid', 'failed', 'cancelled'));

CREATE UNIQUE INDEX IF NOT EXISTS orders_tx_ref_key
  ON public.orders (tx_ref)
  WHERE tx_ref IS NOT NULL;

-- Keep browser clients from tampering with payment state.
REVOKE INSERT, UPDATE ON public.orders FROM anon, authenticated;

GRANT INSERT (customer_name, table_number, items_json, total_price, status)
  ON public.orders TO anon, authenticated;

GRANT UPDATE (status, customer_name, table_number, items_json, total_price)
  ON public.orders TO anon, authenticated;
