/*
# Add server-side admin role allowlist

1. New Table
- `admin_users`
  - `user_id` (uuid, primary key, references auth.users)
  - `created_at` (timestamptz, default now())

2. Security
- RLS enabled with no client policies; only service-role Edge Functions
  can read this table.
- Revoke table privileges from PUBLIC, anon, and authenticated.
- Add admin accounts via Supabase Dashboard (Authentication -> Users), then
  insert their user id into public.admin_users.
*/

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_users FROM PUBLIC, anon, authenticated;
