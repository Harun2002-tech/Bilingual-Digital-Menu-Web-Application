import { handlePreflight, jsonResponse } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabase.ts';
import { syncOrderPaymentByReference } from '../_shared/payments.ts';
import { asRecord, asString } from '../_shared/util.ts';

const REFERENCE_RE = /^[A-Za-z0-9_-]{1,100}$/;

Deno.serve(async (req) => {
  const preflight = handlePreflight(req);
  if (preflight) return preflight;

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    body = asRecord(JSON.parse(raw)) ?? {};
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const txRef = asString(body.tx_ref)?.trim() ?? '';
  if (!txRef || !REFERENCE_RE.test(txRef)) {
    return jsonResponse({ error: 'A valid tx_ref is required.' }, 400);
  }

  try {
    const admin = createAdminClient();
    const result = await syncOrderPaymentByReference(admin, txRef, {
      markFailed: true,
      failureStatus: 'failed',
    });

    if (!result.found) {
      return jsonResponse(
        {
          error: 'Payment not found.',
          paid: false,
          payment_status: 'unpaid',
          order_id: null,
          tx_ref: txRef,
        },
        404,
      );
    }

    if (
      result.reason === 'amount_mismatch' ||
      result.reason === 'currency_mismatch' ||
      result.reason === 'reference_mismatch'
    ) {
      console.error('chapa-verify: payment details mismatch', txRef, result.reason);
      return jsonResponse(
        {
          error: 'Payment details do not match this order. Please contact staff.',
          paid: false,
          payment_status: result.payment_status,
          order_id: result.order_id,
          tx_ref: txRef,
        },
        409,
      );
    }

    return jsonResponse({
      paid: result.paid,
      payment_status: result.payment_status,
      order_id: result.order_id,
      tx_ref: txRef,
    });
  } catch (error) {
    console.error('chapa-verify: verification failed', txRef, error);
    return jsonResponse(
      { error: 'Unable to verify payment right now. Please try again.' },
      502,
    );
  }
});
