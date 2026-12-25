import type { PublicBranding } from '@portfolio/api-client';
import { SAFE_REVALIDATE_SECONDS } from '@/lib/api/api-fetch';
import { contentVersionHeaders } from '@/lib/api/content-version';
import { apiBaseUrl, type Locale } from '@/lib/config';
import { parsePublicBranding } from '@/lib/branding/model';
import { logger, type Logger } from '@/lib/logger';

/**
 * How long the layout waits for the look of the site (D-P3). The setting is decoration: a slow API
 * costs one second at most and then the page is drawn with the defaults.
 */
export const BRANDING_TIMEOUT_MS = 1000;
/** A change of the branding or of the profile (the name) refreshes the answer (C8b, BR21.7). */
export const BRANDING_TAGS = ['branding', 'profile'] as const;
/** The warning for "defaults in use" is written at most once in this many milliseconds (D-O3). */
export const WARNING_INTERVAL_MS = 60_000;

export interface BrandingReadDeps {
  readonly fetchImpl?: typeof fetch;
  readonly baseUrl?: () => string;
  readonly log?: Logger;
  readonly now?: () => number;
}

let lastWarningAt: number | null = null;
let suppressed = 0;

/** For tests: forget when the last warning was written. */
export function resetBrandingWarnings(): void {
  lastWarningAt = null;
  suppressed = 0;
}

/**
 * One warning line a minute for the whole process, with the reason, the wait and how many warnings
 * were left out since the last line; never the body of the answer (D-O3).
 */
function warnUsingDefaults(log: Logger, now: number, reason: string): void {
  if (lastWarningAt !== null && now - lastWarningAt < WARNING_INTERVAL_MS) {
    suppressed += 1;
    return;
  }
  log.log('warn', 'Branding unavailable, using defaults', {
    reason,
    timeoutMs: BRANDING_TIMEOUT_MS,
    suppressedCount: suppressed,
  });
  lastWarningAt = now;
  suppressed = 0;
}

/**
 * Reads the look of the site (contract C11), or null when it cannot be read: a failed connection,
 * a wait over one second, any status but 200, an answer that is not JSON or does not match the
 * schema. The caller then draws the defaults (BR27.3), and because the fallback is made here, outside
 * the `fetch`, a default is never stored under the tag `branding` (D-R2).
 *
 * It does not use `apiFetch` on purpose (D-P3): no second try, no circuit logic and no kept answer.
 */
export async function getPublicBranding(
  locale: Locale,
  deps: BrandingReadDeps = {},
): Promise<PublicBranding | null> {
  const fetchImpl = deps.fetchImpl ?? ((input, init) => fetch(input, init));
  const baseUrl = deps.baseUrl ?? apiBaseUrl;
  const log = deps.log ?? logger();
  const now = deps.now ?? (() => Date.now());

  let reason = 'error';
  try {
    const response = await fetchImpl(`${baseUrl()}/api/public/branding?lang=${locale}`, {
      headers: { accept: 'application/json', ...contentVersionHeaders(BRANDING_TAGS) },
      signal: AbortSignal.timeout(BRANDING_TIMEOUT_MS),
      next: { tags: [...BRANDING_TAGS], revalidate: SAFE_REVALIDATE_SECONDS },
    });

    if (response.status !== 200) {
      await response.body?.cancel().catch(() => undefined);
      reason = `status ${response.status}`;
    } else if (!/json/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel().catch(() => undefined);
      reason = 'not json';
    } else {
      const parsed = parsePublicBranding(await response.json());
      if (parsed) {
        return parsed;
      }
      reason = 'schema';
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    reason = name === 'TimeoutError' ? 'timeout' : name === 'SyntaxError' ? 'not json' : 'error';
  }

  warnUsingDefaults(log, now(), reason);
  return null;
}
