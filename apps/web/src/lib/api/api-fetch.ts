import { contentVersionHeaders } from '@/lib/api/content-version';
import { apiBaseUrl } from '@/lib/config';
import { logger, type Logger } from '@/lib/logger';

/** Seconds a fetched answer lives in the data cache of Next.js, when no change is announced (PS21, D3). */
export const SAFE_REVALIDATE_SECONDS = 60;
export const ATTEMPT_TIMEOUT_MS = 2000;
export const RETRY_DELAY_MS = 200;
export const TOTAL_DEADLINE_MS = 4500;
export const BREAKER_FAILURES = 5;
export const BREAKER_OPEN_MS = 10_000;
export const LAST_GOOD_MAX = 200;

export type ApiResult<T> =
  | {
      readonly kind: 'ok';
      readonly data: T;
      /** True when the answer is the last good one, kept because the API fails. */ readonly stale: boolean;
    }
  | { readonly kind: 'not-found' };

/** The API did not give an answer and no earlier good answer exists (PS20): the page shows the 503 notice. */
export class ApiUnavailableError extends Error {
  constructor(readonly reason: string) {
    super(`The API is unavailable: ${reason}`);
    this.name = 'ApiUnavailableError';
  }
}

export interface ApiFetchOptions {
  /** Cache tags (PS21) of the answer. */
  readonly tags: readonly string[];
  /** The route of the page that asked, for the log. */
  readonly route: string;
  readonly traceparent?: string | null;
}

export interface ApiClientDeps {
  readonly fetchImpl?: typeof fetch;
  readonly now?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly baseUrl?: () => string;
  readonly log?: Logger;
}

export interface ApiClient {
  apiFetch<T>(path: string, options: ApiFetchOptions): Promise<ApiResult<T>>;
  /** For tests. */
  readonly state: {
    readonly failures: number;
    readonly open: boolean;
    readonly lastGoodCount: number;
  };
}

type Outcome = 'ok' | 'retry' | 'not-found' | 'fallback' | 'breaker-open' | 'error';

/**
 * The one place the web reads content from the API (PD3). A try waits 2 seconds; a try that fails
 * by error, timeout or a 5xx is repeated once after 200 ms, inside a total of 4.5 seconds. After
 * five failed reads in a row the breaker opens for 10 seconds, and no call goes to the network but
 * one trial when it closes again. While the API fails, the last good answer of the same address is
 * served; without one the call throws `ApiUnavailableError` (the page becomes the 503 notice). A 404 is an answer, not a failure. Answers are fetched with cache tags so that a
 * change announced by the API refreshes them (C8).
 */
export function createApiClient(deps: ApiClientDeps = {}): ApiClient {
  const fetchImpl = deps.fetchImpl ?? ((input, init) => fetch(input, init));
  const now = deps.now ?? (() => Date.now());
  const sleep =
    deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const baseUrl = deps.baseUrl ?? apiBaseUrl;
  const log = deps.log ?? logger();

  const lastGood = new Map<string, unknown>();
  let failures = 0;
  let openedAt: number | null = null;
  let probing = false;

  const remember = (url: string, data: unknown) => {
    // Refreshes the position, and drops the oldest entry past the limit.
    lastGood.delete(url);
    lastGood.set(url, data);
    if (lastGood.size > LAST_GOOD_MAX) {
      const oldest = lastGood.keys().next().value;
      if (oldest !== undefined) {
        lastGood.delete(oldest);
      }
    }
  };

  async function apiFetch<T>(path: string, options: ApiFetchOptions): Promise<ApiResult<T>> {
    const url = `${baseUrl()}${path}`;
    const started = now();
    const done = (outcome: Outcome, level: 'debug' | 'info' | 'warn') =>
      log.log(level, 'API call', {
        route: options.route,
        apiDurationMs: now() - started,
        outcome,
      });
    const fallback = (outcome: 'fallback' | 'breaker-open', reason: string): ApiResult<T> => {
      if (lastGood.has(url)) {
        done(outcome, 'warn');
        return { kind: 'ok', data: lastGood.get(url) as T, stale: true };
      }
      done('error', 'warn');
      throw new ApiUnavailableError(reason);
    };

    if (openedAt !== null) {
      const closedAgain = now() - openedAt >= BREAKER_OPEN_MS;
      if (!closedAgain || probing) {
        return fallback('breaker-open', 'the breaker is open');
      }
      probing = true; // Half open: this call is the one trial.
    }

    const deadline = started + TOTAL_DEADLINE_MS;
    let reason = 'no answer';
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) {
          await sleep(RETRY_DELAY_MS);
        }
        const remaining = deadline - now();
        if (remaining <= 0) {
          break;
        }
        try {
          const headers: Record<string, string> = {
            accept: 'application/json',
            ...contentVersionHeaders(options.tags),
          };
          if (options.traceparent) {
            headers.traceparent = options.traceparent;
          }
          const response = await fetchImpl(url, {
            headers,
            signal: AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, remaining)),
            next: { tags: [...options.tags], revalidate: SAFE_REVALIDATE_SECONDS },
          });

          if (response.status === 404) {
            await response.body?.cancel().catch(() => undefined);
            failures = 0;
            openedAt = null;
            lastGood.delete(url);
            done('not-found', 'info');
            return { kind: 'not-found' };
          }
          if (response.status === 200) {
            const data = (await response.json()) as T;
            remember(url, data);
            failures = 0;
            openedAt = null;
            done(attempt === 0 ? 'ok' : 'retry', attempt === 0 ? 'debug' : 'info');
            return { kind: 'ok', data, stale: false };
          }
          await response.body?.cancel().catch(() => undefined);
          reason = `status ${response.status}`;
          if (response.status < 500) {
            // The API understood the call and refused it: repeating cannot help, and it is not an outage.
            return fallback('fallback', reason);
          }
        } catch (error) {
          if (error instanceof ApiUnavailableError) {
            throw error;
          }
          reason = error instanceof Error ? error.name : 'unknown';
        }
      }

      failures += 1;
      if (failures >= BREAKER_FAILURES || openedAt !== null) {
        openedAt = now();
      }
      return fallback('fallback', reason);
    } finally {
      probing = false;
    }
  }

  return {
    apiFetch,
    get state() {
      return { failures, open: openedAt !== null, lastGoodCount: lastGood.size };
    },
  };
}

let shared: ApiClient | undefined;

/** The client of the process. */
export function apiFetch<T>(path: string, options: ApiFetchOptions): Promise<ApiResult<T>> {
  shared ??= createApiClient();
  return shared.apiFetch<T>(path, options);
}

/** For tests: forget the state of the process client. */
export function resetApiClient(): void {
  shared = undefined;
}
