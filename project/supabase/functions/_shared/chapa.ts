import { asRecord, asString, toChapaV1Phone } from './util.ts';

export type ChapaApiVersion = 'v1' | 'v2';

const CHAPA_V1_BASE = 'https://api.chapa.co/v1';
const CHAPA_V2_BASE = 'https://api.chapa.global/v2';

export class ChapaApiError extends Error {
  status: number;
  payload: unknown;

  constructor(message: string, status: number, payload: unknown) {
    super(message);
    this.name = 'ChapaApiError';
    this.status = status;
    this.payload = payload;
  }
}

export function getChapaSecretKey(): string {
  const key = Deno.env.get('CHAPA_SECRET_KEY');
  if (!key) throw new Error('CHAPA_SECRET_KEY is not configured');
  return key;
}

export function getChapaWebhookSecret(): string {
  const secret = Deno.env.get('CHAPA_WEBHOOK_SECRET');
  if (!secret) throw new Error('CHAPA_WEBHOOK_SECRET is not configured');
  return secret;
}

/**
 * Resolves which Chapa API to call. Set CHAPA_API_VERSION=v1|v2 explicitly
 * when needed; otherwise infer from the secret key prefix and default to v1.
 */
export function getChapaApiVersion(): ChapaApiVersion {
  const configured = (Deno.env.get('CHAPA_API_VERSION') ?? '').trim().toLowerCase();
  if (configured === 'v1' || configured === 'v2') return configured;

  const key = Deno.env.get('CHAPA_SECRET_KEY') ?? '';
  if (key.startsWith('CHAPA_')) return 'v2';
  return 'v1';
}

/** Unique merchant reference (<= 20 chars, required by Chapa v2). */
export function createChapaReference(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `ours_${hex.slice(0, 15)}`;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    const byte = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(byte)) return null;
    bytes[i] = byte;
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Verifies Chapa's `x-chapa-signature` header.
 * The header is a lowercase hex HMAC-SHA256 of the exact raw request body,
 * keyed with CHAPA_WEBHOOK_SECRET. Uses a constant-time comparison.
 */
export async function verifyChapaWebhookSignature(
  rawBody: string,
  receivedSignature: string | null | undefined,
  webhookSecret: string,
): Promise<boolean> {
  if (!webhookSecret || !receivedSignature) return false;

  const signature = receivedSignature.trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(signature)) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody)));
  const received = hexToBytes(signature);
  if (!received) return false;

  // Compare the freshly computed digest with the decoded header bytes.
  return timingSafeEqual(mac, received);
}

export interface ChapaInitializeInput {
  amount: number; // major units, e.g. ETB
  reference: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  callbackUrl: string;
  returnUrl: string;
  title: string;
  description: string;
  meta?: Record<string, string | number | boolean | null>;
}

export interface ChapaInitializeResult {
  checkoutUrl: string;
  reference: string;
  apiVersion: ChapaApiVersion;
  raw: unknown;
}

async function readJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

const CHAPA_TEXT_DISALLOWED = /[^A-Za-z0-9 ._-]+/g;

export function sanitizeChapaText(value: string, maxLength: number): string {
  const cleaned = value
    .replace(CHAPA_TEXT_DISALLOWED, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
    .trim();
  return cleaned;
}

export function formatChapaResponseMessage(payload: unknown): string {
  const record = asRecord(payload);
  if (!record) {
    if (typeof payload === 'string') return payload;
    try {
      return JSON.stringify(payload);
    } catch {
      return 'Unknown response';
    }
  }

  const message = record.message ?? record.error;
  if (message === undefined || message === null) return 'Unknown response';
  if (typeof message === 'string') return message;
  try {
    return JSON.stringify(message);
  } catch {
    return String(message);
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  const formatted = formatChapaResponseMessage(payload);
  return formatted && formatted !== 'Unknown response' ? formatted : fallback;
}

export async function initializeChapaPayment(
  input: ChapaInitializeInput,
): Promise<ChapaInitializeResult> {
  const secretKey = getChapaSecretKey();
  const apiVersion = getChapaApiVersion();
  const isV2 = apiVersion === 'v2';
  const amount = Math.round(input.amount * 100) / 100;
  const safeTitle = sanitizeChapaText(input.title, 16) || 'Ours Cafe';
  const safeDescription = sanitizeChapaText(input.description, 120) || 'Order payment';

  const headers: Record<string, string> = {
    Authorization: `Bearer ${secretKey}`,
    'Content-Type': 'application/json',
  };

  let url: string;
  let body: Record<string, unknown>;

  if (isV2) {
    headers['Idempotency-Key'] = `init-${input.reference}`;
    url = `${CHAPA_V2_BASE}/payments/hosted`;
    body = {
      amount: Math.round(amount * 100), // integer cents
      currency: 'ETB',
      merchant_reference: input.reference,
      customer: {
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        ...(input.phone ? { phone_number: input.phone } : {}),
      },
      return_url: input.returnUrl,
      ...(input.meta ? { meta: input.meta } : {}),
      customization: {
        title: safeTitle,
        description: safeDescription,
      },
    };
  } else {
    url = `${CHAPA_V1_BASE}/transaction/initialize`;
    const phone = toChapaV1Phone(input.phone);
    body = {
      amount: amount.toFixed(2),
      currency: 'ETB',
      email: input.email,
      first_name: input.firstName,
      last_name: input.lastName,
      ...(phone ? { phone_number: phone } : {}),
      tx_ref: input.reference,
      callback_url: input.callbackUrl,
      return_url: input.returnUrl,
      ...(input.meta ? { meta: input.meta } : {}),
      customization: {
        title: safeTitle,
        description: safeDescription,
      },
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const payload = await readJsonSafe(response);
  const record = asRecord(payload);
  const data = asRecord(record?.data);

  if (!response.ok || record?.status !== 'success') {
    throw new ChapaApiError(
      extractErrorMessage(payload, `Chapa initialization failed (${response.status})`),
      response.status,
      payload,
    );
  }

  const checkoutUrl = asString(data?.checkout_url);
  if (!checkoutUrl) {
    throw new ChapaApiError('Chapa did not return a checkout URL', 502, payload);
  }

  return {
    checkoutUrl,
    reference: input.reference,
    apiVersion,
    raw: payload,
  };
}

export type ChapaVerificationStatus = 'paid' | 'pending' | 'failed' | 'not_found';

export interface ChapaVerificationResult {
  paid: boolean;
  status: ChapaVerificationStatus;
  rawStatus: string | null;
  amount: number; // normalized to major units (ETB)
  currency: string;
  reference: string;
  merchantReference: string | null;
  chapaReference: string | null;
  paymentMethod: string | null;
  apiVersion: ChapaApiVersion;
  raw: unknown;
}

function normalizeVerificationStatus(
  apiVersion: ChapaApiVersion,
  rawStatus: string,
): ChapaVerificationStatus {
  const value = rawStatus.trim().toLowerCase();
  if (!value) return 'pending';

  if (apiVersion === 'v2') {
    if (value === 'success') return 'paid';
    if (['failed', 'cancelled', 'canceled', 'blocked', 'reversed'].includes(value)) return 'failed';
    return 'pending';
  }

  if (value === 'success' || value === 'paid') return 'paid';
  if (['failed', 'cancelled', 'canceled'].includes(value)) return 'failed';
  return 'pending';
}

export async function verifyChapaPayment(reference: string): Promise<ChapaVerificationResult> {
  const secretKey = getChapaSecretKey();
  const apiVersion = getChapaApiVersion();
  const encodedRef = encodeURIComponent(reference);

  const url =
    apiVersion === 'v2'
      ? `${CHAPA_V2_BASE}/payments/${encodedRef}/verify`
      : `${CHAPA_V1_BASE}/transaction/verify/${encodedRef}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${secretKey}` },
  });

  const payload = await readJsonSafe(response);
  const record = asRecord(payload);
  const data = asRecord(record?.data);

  if (response.status === 404) {
    return {
      paid: false,
      status: 'not_found',
      rawStatus: null,
      amount: 0,
      currency: 'ETB',
      reference,
      merchantReference: null,
      chapaReference: null,
      paymentMethod: null,
      apiVersion,
      raw: payload,
    };
  }

  if (!response.ok || record?.status === 'error') {
    throw new ChapaApiError(
      extractErrorMessage(payload, `Chapa verification failed (${response.status})`),
      response.status,
      payload,
    );
  }

  if (!data) {
    throw new ChapaApiError('Chapa verification returned no data', 502, payload);
  }

  const rawStatus = asString(data.status) ?? null;
  const status = normalizeVerificationStatus(apiVersion, rawStatus ?? '');
  const rawAmount = Number(data.amount);
  const amount = Number.isFinite(rawAmount)
    ? apiVersion === 'v2'
      ? rawAmount / 100
      : rawAmount
    : 0;
  const currency = (asString(data.currency) ?? 'ETB').trim().toUpperCase();

  return {
    paid: status === 'paid',
    status,
    rawStatus,
    amount,
    currency,
    reference,
    merchantReference:
      asString(data.merchant_reference) ?? asString(data.tx_ref) ?? reference,
    chapaReference: asString(data.chapa_reference) ?? asString(data.reference),
    paymentMethod: asString(data.payment_method) ?? asString(data.method),
    apiVersion,
    raw: payload,
  };
}

export interface ChapaWebhookEvent {
  isPaymentEvent: boolean;
  success: boolean;
  failed: boolean;
  cancelled: boolean;
  reference: string | null;
  orderId: string | null;
  event: string | null;
  chapaReference: string | null;
  paymentMethod: string | null;
  mode: string | null;
}

/**
 * Normalizes both Chapa v1 (charge.* with tx_ref) and v2 (payment.* with
 * merchant_reference) webhook payloads. This only interprets the authenticated
 * notification; fulfillment always requires a fresh verify API call.
 */
export function parseChapaWebhook(payload: unknown): ChapaWebhookEvent {
  const record = asRecord(payload) ?? {};
  const meta = asRecord(record.meta);
  const webhookType = asString(record.webhook_type)?.toLowerCase() ?? null;
  const rawEvent = asString(record.event)?.toLowerCase() ?? null;
  const rawStatus = asString(record.status)?.toLowerCase() ?? null;

  const reference =
    asString(record.merchant_reference) ??
    asString(record.tx_ref) ??
    asString(record.trx_ref) ??
    asString(meta?.merchant_reference) ??
    asString(meta?.tx_ref);

  const isPaymentEvent = webhookType
    ? webhookType === 'payment'
    : rawEvent
      ? rawEvent.startsWith('charge.') || rawEvent.startsWith('payment.')
      : reference !== null;

  let success = false;
  let failed = false;
  let cancelled = false;

  if (rawEvent) {
    success = rawEvent === 'payment.success' || rawEvent === 'charge.success';
    cancelled = rawEvent === 'payment.cancelled' || rawEvent === 'charge.cancelled';
    failed =
      !success &&
      !cancelled &&
      [
        'payment.failed',
        'payment.incomplete',
        'payment.blocked',
        'charge.failed',
      ].includes(rawEvent);
  } else if (rawStatus) {
    success = rawStatus === 'success';
    failed = rawStatus === 'failed';
    cancelled = rawStatus === 'cancelled';
  }

  return {
    isPaymentEvent,
    success,
    failed,
    cancelled,
    reference,
    orderId: asString(meta?.order_id),
    event: rawEvent,
    chapaReference: asString(record.chapa_reference) ?? asString(record.reference),
    paymentMethod: asString(record.payment_method),
    mode: asString(record.mode),
  };
}
