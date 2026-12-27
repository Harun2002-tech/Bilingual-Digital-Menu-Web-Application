import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

export class AdminApiError extends Error {
  status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
  }
}

async function readAdminApiError(error: unknown, fallback: string): Promise<AdminApiError> {
  if (error instanceof FunctionsHttpError) {
    const status = error.context.status;
    try {
      const body = (await error.context.json()) as { error?: unknown };
      if (typeof body?.error === 'string' && body.error) {
        return new AdminApiError(body.error, status);
      }
    } catch {
      // ignore unreadable error bodies
    }
    return new AdminApiError(fallback, status);
  }
  return new AdminApiError(
    error instanceof Error && error.message ? error.message : fallback,
  );
}

export async function callAdminApi<T>(body: Record<string, unknown>): Promise<T> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const session = sessionData.session;
  if (sessionError || !session) {
    throw new AdminApiError('Unauthorized.', 401);
  }

  const { data, error } = await supabase.functions.invoke('admin-api', {
    body,
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (error) {
    throw await readAdminApiError(error, 'Admin request failed.');
  }

  return data as T;
}
