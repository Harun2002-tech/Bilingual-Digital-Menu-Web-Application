/*
# Add table_number column to orders and service_requests

1. Modified Tables
- `orders`
  - Added `table_number` (text, nullable — e.g. 'T-01') so the kitchen knows which table placed the order
- `service_requests`
  - Added `table_number` (text, nullable — e.g. 'T-01') so staff know which table requested service

Both columns allow NULL to keep backwards compatibility with existing rows (Takeaway / Table N/A).
*/

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS table_number text;

ALTER TABLE service_requests
  ADD COLUMN IF NOT EXISTS table_number text;