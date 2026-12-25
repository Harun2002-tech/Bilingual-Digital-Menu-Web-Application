import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { verifyChapaPayment, type ChapaVerificationResult } from './chapa.ts';
import { amountsMatch } from './util.ts';

export type OrderPaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'cancelled';

export type PaymentSyncReason =
  | 'not_found'
  | 'amount_mismatch'
  | 'currency_mismatch'
  | 'reference_mismatch'
  | 'verification_pending'
  | 'verification_failed';

export interface PaymentSyncResult {
  found: boolean;
  paid: boolean;
  payment_status: OrderPaymentStatus;
  order_id: string | null;
  tx_ref: string;
  reason?: PaymentSyncReason;
  verification?: ChapaVerificationResult;
}

interface OrderRow {
  id: string;
  total_price: number | string;
  payment_status: OrderPaymentStatus | null;
  tx_ref: string | null;
}

export interface SyncOptions {
  /** Update payment_status to failed/cancelled when verification does not confirm payment. */
  markFailed?: boolean;
  failureStatus?: 'failed' | 'cancelled';
  /** Also mark failed when the provider has no record yet (signed failure webhook). */
  markUnverifiedFailure?: boolean;
}

function asPaymentStatus(value: unknown): OrderPaymentStatus {
  if (
    value === 'unpaid' ||
    value === 'pending' ||
    value === 'paid' ||
    value === 'failed' ||
    value === 'cancelled'
  ) {
    return value;
  }
  return 'unpaid';
}

/**
 * Server-side source of truth for payment state.
 * Finds an order by merchant reference, verifies it with Chapa's verify API,
 * checks amount/currency/reference, and updates the order idempotently.
 */
export async function syncOrderPaymentByReference(
  admin: SupabaseClient,
  reference: string,
  options: SyncOptions = {},
): Promise<PaymentSyncResult> {
  const { data: orderData, error: orderError } = await admin
    .from('orders')
    .select('id, total_price, payment_status, tx_ref')
    .eq('tx_ref', reference)
    .maybeSingle();

  if (orderError) {
    throw new Error(`Failed to load order for reference: ${orderError.message}`);
  }

  if (!orderData) {
    return {
      found: false,
      paid: false,
      payment_status: 'unpaid',
      order_id: null,
      tx_ref: reference,
      reason: 'not_found',
    };
  }

  const order = orderData as OrderRow;
  const currentStatus = asPaymentStatus(order.payment_status);

  if (currentStatus === 'paid') {
    return {
      found: true,
      paid: true,
      payment_status: 'paid',
      order_id: order.id,
      tx_ref: reference,
    };
  }

  const verification = await verifyChapaPayment(reference);

  if (verification.paid) {
    const expectedAmount = Number(order.total_price);

    if (verification.currency !== 'ETB') {
      return {
        found: true,
        paid: false,
        payment_status: currentStatus,
        order_id: order.id,
        tx_ref: reference,
        reason: 'currency_mismatch',
        verification,
      };
    }

    if (!amountsMatch(verification.amount, expectedAmount)) {
      return {
        found: true,
        paid: false,
        payment_status: currentStatus,
        order_id: order.id,
        tx_ref: reference,
        reason: 'amount_mismatch',
        verification,
      };
    }

    if (verification.merchantReference && verification.merchantReference !== reference) {
      return {
        found: true,
        paid: false,
        payment_status: currentStatus,
        order_id: order.id,
        tx_ref: reference,
        reason: 'reference_mismatch',
        verification,
      };
    }

    const { data: updated, error: updateError } = await admin
      .from('orders')
      .update({
        payment_status: 'paid',
        payment_provider: 'chapa',
        payment_method: verification.paymentMethod,
        chapa_reference: verification.chapaReference,
        paid_at: new Date().toISOString(),
      })
      .eq('id', order.id)
      .neq('payment_status', 'paid')
      .select('id')
      .maybeSingle();

    if (updateError) {
      throw new Error(`Failed to mark order paid: ${updateError.message}`);
    }

    if (!updated) {
      // Another request may have marked it paid concurrently.
      const { data: latest, error: latestError } = await admin
        .from('orders')
        .select('payment_status')
        .eq('id', order.id)
        .maybeSingle();

      if (latestError) throw latestError;
      if (asPaymentStatus(latest?.payment_status) !== 'paid') {
        throw new Error('Order payment status was not updated');
      }
    }

    return {
      found: true,
      paid: true,
      payment_status: 'paid',
      order_id: order.id,
      tx_ref: reference,
      verification,
    };
  }

  if (options.markFailed) {
    const shouldMarkFailed =
      verification.status === 'failed' ||
      (options.markUnverifiedFailure === true && verification.status === 'not_found');

    if (shouldMarkFailed) {
      const nextStatus = options.failureStatus ?? 'failed';
      const { error: failError } = await admin
        .from('orders')
        .update({ payment_status: nextStatus })
        .eq('id', order.id)
        .neq('payment_status', 'paid');

      if (failError) {
        throw new Error(`Failed to update failed payment state: ${failError.message}`);
      }

      return {
        found: true,
        paid: false,
        payment_status: nextStatus,
        order_id: order.id,
        tx_ref: reference,
        reason: 'verification_failed',
        verification,
      };
    }
  }

  return {
    found: true,
    paid: false,
    payment_status: currentStatus,
    order_id: order.id,
    tx_ref: reference,
    reason: verification.status === 'failed' ? 'verification_failed' : 'verification_pending',
    verification,
  };
}
