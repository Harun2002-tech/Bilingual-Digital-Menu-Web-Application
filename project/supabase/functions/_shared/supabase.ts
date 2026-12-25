import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export function getSupabaseUrl(): string {
  const url = Deno.env.get('SUPABASE_URL');
  if (!url) throw new Error('SUPABASE_URL is not configured');
  return url;
}

/**
 * Secrets are injected as a JSON dictionary of named keys, e.g.
 * {"default":"sb_secret_...","billing":"sb_secret_..."}.
 * Always read the value for a key name; never pass the raw JSON string as an API key.
 */
export function getSecretKey(): string {
  const raw = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!raw) throw new Error('SUPABASE_SECRET_KEYS is not configured');

  let keys: Record<string, string>;
  try {
    keys = JSON.parse(raw) as Record<string, string>;
  } catch {
    throw new Error('SUPABASE_SECRET_KEYS is not valid JSON');
  }

  const key = keys.default ?? Object.values(keys)[0];
  if (!key) throw new Error('No secret key found in SUPABASE_SECRET_KEYS');
  return key;
}

/**
 * Server-side client that bypasses RLS. Only use inside Edge Functions for
 * trusted operations (payments, webhooks, admin reads).
 */
export function createAdminClient(): SupabaseClient {
  return createClient(getSupabaseUrl(), getSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
