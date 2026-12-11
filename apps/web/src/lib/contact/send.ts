import type { components } from '@portfolio/api-client';
import {
  CONTACT_FIELDS,
  type ContactField,
  type FieldErrorCode,
  type FieldErrors,
} from '@/lib/contact/validate';

export type ContactPayload = components['schemas']['ContactRequest'];

export const CONTACT_PATH = '/api/public/contact';
export const SEND_TIMEOUT_MS = 20_000;

/** Every way a send can end; the page needs nothing else of the response. */
export type SendResult =
  | { readonly kind: 'sent' }
  | { readonly kind: 'invalid'; readonly errors: FieldErrors }
  | { readonly kind: 'rate-limited'; readonly minutes: number | null }
  | { readonly kind: 'failed' };

const FAILED: SendResult = { kind: 'failed' };
const CODES: readonly string[] = ['required', 'too_short', 'too_long', 'invalid_format'];

/** The errors of the three fields in a 422 body; anything unreadable gives none. */
function fieldErrors(problem: unknown): FieldErrors {
  const list = (problem as { errors?: unknown } | null)?.errors;
  const errors: FieldErrors = {};
  if (!Array.isArray(list)) {
    return errors;
  }
  for (const item of list as unknown[]) {
    const { field, code } = (item ?? {}) as { field?: unknown; code?: unknown };
    const known = CONTACT_FIELDS.find((name): name is ContactField => name === field);
    if (known && typeof code === 'string') {
      // A code this page does not know still marks the field.
      errors[known] ??= CODES.includes(code) ? (code as FieldErrorCode) : 'invalid_format';
    }
  }
  return errors;
}

/** `Retry-After` is in seconds; the page says whole minutes, rounded up. */
function retryMinutes(header: string | null): number | null {
  const seconds = Number(header ?? '');
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds / 60) : null;
}

/**
 * Sends one message (contract C1). It never throws and never logs: a lost network, a wait of more
 * than 20 seconds and every unexpected status are the same `failed` result.
 */
export async function sendContact(payload: ContactPayload): Promise<SendResult> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), SEND_TIMEOUT_MS);
  try {
    const response = await fetch(CONTACT_PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: abort.signal,
    });
    if (response.status === 202) {
      return { kind: 'sent' };
    }
    if (response.status === 429) {
      return { kind: 'rate-limited', minutes: retryMinutes(response.headers.get('Retry-After')) };
    }
    if (response.status === 422) {
      const errors = fieldErrors(await response.json().catch(() => null));
      return Object.keys(errors).length > 0 ? { kind: 'invalid', errors } : FAILED;
    }
    return FAILED;
  } catch {
    return FAILED;
  } finally {
    clearTimeout(timer);
  }
}
