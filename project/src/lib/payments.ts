import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { PaymentStatus } from '@/types';

export const ORDER_ID_KEY = 'ours_cafe_last_order_id';

export interface ChapaInitializeInput {
  items: { id: string; quantity: number }[];
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  table_number?: string | null;
  lang: 'en' | 'am';
  return_path?: string;
}

export interface ChapaInitializeResult {
  checkout_url: string;
  tx_ref: string;
  order_id: string;
}

export interface ChapaVerifyResult {
  paid: boolean;
  payment_status: PaymentStatus;
  order_id: string | null;
  tx_ref: string;
}

export class PaymentFunctionError extends Error {
  status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'PaymentFunctionError';
    this.status = status;
  }
}

async function readFunctionError(error: unknown, fallback: string): Promise<PaymentFunctionError> {
  if (error instanceof FunctionsHttpError) {
    const status = error.context.status;
    try {
      const body = (await error.context.json()) as { error?: unknown };
      if (typeof body?.error === 'string' && body.error) {
        return new PaymentFunctionError(body.error, status);
      }
    } catch {
      // ignore unreadable error bodies
    }
    return new PaymentFunctionError(fallback, status);
  }
  return new PaymentFunctionError(
    error instanceof Error && error.message ? error.message : fallback,
  );
}

export async function initializeChapaPayment(
  input: ChapaInitializeInput,
): Promise<ChapaInitializeResult> {
  const { data, error } = await supabase.functions.invoke('chapa-initialize', { body: input });
  if (error) throw await readFunctionError(error, 'Unable to start payment.');

  const result = data as Partial<ChapaInitializeResult> | null;
  if (
    !result ||
    typeof result.checkout_url !== 'string' ||
    typeof result.tx_ref !== 'string' ||
    typeof result.order_id !== 'string'
  ) {
    throw new PaymentFunctionError('Unexpected response from payment server.');
  }

  return {
    checkout_url: result.checkout_url,
    tx_ref: result.tx_ref,
    order_id: result.order_id,
  };
}

export async function verifyChapaPayment(txRef: string): Promise<ChapaVerifyResult> {
  const { data, error } = await supabase.functions.invoke('chapa-verify', {
    body: { tx_ref: txRef },
  });
  if (error) throw await readFunctionError(error, 'Unable to verify payment.');

  const result = data as Partial<ChapaVerifyResult> | null;
  if (
    !result ||
    typeof result.paid !== 'boolean' ||
    typeof result.payment_status !== 'string'
  ) {
    throw new PaymentFunctionError('Unexpected response from payment server.');
  }

  return {
    paid: result.paid,
    payment_status: result.payment_status as PaymentStatus,
    order_id: typeof result.order_id === 'string' ? result.order_id : null,
    tx_ref: typeof result.tx_ref === 'string' ? result.tx_ref : txRef,
  };
}
