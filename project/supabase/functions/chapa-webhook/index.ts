import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createAdminClient } from '../_shared/supabase.ts';
import {
  getChapaSecretKey,
  getChapaWebhookSecret,
  parseChapaWebhook,
  verifyChapaWebhookSignature,
} from '../_shared/chapa.ts';
import { syncOrderPaymentByReference } from '../_shared/payments.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  // Read the exact raw bytes first: the signature is computed over this body.
  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return jsonResponse({ error: 'Unable to read request body.' }, 400);
  }

  let webhookSecret: string;
  try {
    webhookSecret = getChapaWebhookSecret();
  } catch {
    console.error('chapa-webhook: CHAPA_WEBHOOK_SECRET is not configured');
    return jsonResponse({ error: 'Webhook is not configured.' }, 500);
  }

  const signature = req.headers.get('x-chapa-signature');
  let signatureValid = false;
  if (signature) {
    try {
      signatureValid = await verifyChapaWebhookSignature(rawBody, signature, webhookSecret);

      // Chapa v1 documents the payload HMAC as being signed with the account
      // secret key, while the dashboard calls it a "secret hash". Accept either
      // configured secret, without logging either value.
      if (!signatureValid) {
        let legacySecret = '';
        try {
          legacySecret = getChapaSecretKey();
        } catch {
          legacySecret = '';
        }
        if (legacySecret && legacySecret !== webhookSecret) {
          signatureValid = await verifyChapaWebhookSignature(rawBody, signature, legacySecret);
          if (signatureValid) {
            console.warn('chapa-webhook: signature verified with CHAPA_SECRET_KEY');
          }
        }
      }
    } catch (error) {
      console.error(
        'chapa-webhook: signature verification error',
        error instanceof Error ? error.message : 'unknown error',
      );
    }
  }

  if (!signatureValid) {
    console.warn('chapa-webhook: rejected request with missing or invalid signature', {
      headerPresent: Boolean(signature),
      headerLooksLikeHex: Boolean(signature && /^[a-f0-9]{64}$/i.test(signature.trim())),
    });
    return jsonResponse({ error: 'Invalid signature.' }, 401);
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ error: 'Invalid JSON body.' }, 400);
  }

  const event = parseChapaWebhook(payload);

  if (!event.isPaymentEvent) {
    return jsonResponse({ received: true, ignored: true }, 200);
  }

  if (!event.reference) {
    console.warn('chapa-webhook: payment event without reference', event.event);
    return jsonResponse({ received: true, ignored: true }, 200);
  }

  if (!event.success && !event.failed && !event.cancelled) {
    // Informational events (e.g. auth_needed) do not change payment state.
    return jsonResponse({ received: true }, 200);
  }

  try {
    const admin = createAdminClient();
    const result = await syncOrderPaymentByReference(admin, event.reference, {
      markFailed: event.failed || event.cancelled,
      failureStatus: event.cancelled ? 'cancelled' : 'failed',
      markUnverifiedFailure: true,
    });

    if (!result.found) {
      console.warn('chapa-webhook: no order for reference', event.reference);
    } else if (!result.paid) {
      console.warn(
        'chapa-webhook: payment not confirmed',
        event.reference,
        result.reason ?? result.payment_status,
      );
    } else {
      console.log('chapa-webhook: order paid', result.order_id, event.reference);
    }

    // 200 acknowledges receipt; duplicate deliveries are safe (idempotent updates).
    return jsonResponse({ received: true }, 200);
  } catch (error) {
    console.error('chapa-webhook: processing failed', event.reference, error);
    // Non-2xx asks Chapa to retry the delivery later.
    return jsonResponse({ error: 'Webhook processing failed.' }, 500);
  }
});
