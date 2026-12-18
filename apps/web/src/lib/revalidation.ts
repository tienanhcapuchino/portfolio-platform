import { createHmac, timingSafeEqual } from 'node:crypto';

export const MAX_BODY_BYTES = 4096;
export const MAX_SKEW_SECONDS = 60;
export const MIN_SECRET_LENGTH = 32;
/** `branding` is the look of the site (U11, C8b); the API announces it in `RevalidationTags.Branding`. */
export const STATIC_TAGS: ReadonlySet<string> = new Set([
  'projects',
  'posts',
  'profile',
  'pages',
  'rss',
  'sitemap',
  'branding',
]);
const ITEM_TAG = /^(project|post|page):[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The tags the API may announce (C8); anything else is ignored, so a signed message cannot flush arbitrary cache keys. */
export const isKnownTag = (tag: unknown): tag is string =>
  typeof tag === 'string' && tag.length <= 100 && (STATIC_TAGS.has(tag) || ITEM_TAG.test(tag));

/** Lower-case hex HMAC-SHA256 of `"<timestamp>.<body>"`, the same as the API signs (C8). */
export function sign(secret: string, timestamp: string, body: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

export type Verdict =
  | { readonly ok: true; readonly tags: string[]; readonly pathCount: number }
  | { readonly ok: false };

export interface VerifyInput {
  readonly secret: string | undefined;
  readonly signature: string | null;
  readonly timestamp: string | null;
  readonly body: string;
  /** Epoch seconds. */
  readonly now: number;
}

const FAILED: Verdict = { ok: false };

/**
 * Checks a message of the API. Every failure (no secret, a bad or old timestamp, a wrong
 * signature, a body that is too large or not the expected shape) gives the same verdict, so the
 * caller answers all of them alike and learns nothing to an attacker (SD3).
 */
export function verifyRevalidation({
  secret,
  signature,
  timestamp,
  body,
  now,
}: VerifyInput): Verdict {
  if (!secret || secret.length < MIN_SECRET_LENGTH || !signature || !timestamp) {
    return FAILED;
  }
  if (Buffer.byteLength(body, 'utf8') > MAX_BODY_BYTES || !/^\d{1,12}$/.test(timestamp)) {
    return FAILED;
  }
  if (Math.abs(now - Number(timestamp)) > MAX_SKEW_SECONDS) {
    return FAILED;
  }
  const expected = Buffer.from(sign(secret, timestamp, body), 'utf8');
  const given = Buffer.from(signature.toLowerCase(), 'utf8');
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return FAILED;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return FAILED;
  }
  const tags = (parsed as { tags?: unknown })?.tags;
  if (!Array.isArray(tags)) {
    return FAILED;
  }
  const paths = (parsed as { paths?: unknown }).paths;
  return {
    ok: true,
    tags: [...new Set(tags.filter(isKnownTag))],
    // Paths are only counted: the pages are refreshed through their tags (PD4).
    pathCount: Array.isArray(paths) ? paths.length : 0,
  };
}
