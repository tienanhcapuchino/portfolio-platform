import { createPortfolioClient } from '@portfolio/api-client';

export type ApiStatus = 'operational' | 'unavailable';

export const API_TIMEOUT_MS = 2000;

export interface TraceContext {
  readonly traceparent?: string | null;
  readonly tracestate?: string | null;
}

/**
 * Asks the API for readiness from the server side. Anything but a 200 in time means
 * "unavailable"; the reason only goes to the server log, never to the page.
 */
export async function getApiStatus(
  trace: TraceContext = {},
  baseUrl: string = process.env.API_INTERNAL_URL || 'http://localhost:5000',
  timeoutMs: number = API_TIMEOUT_MS,
): Promise<ApiStatus> {
  const headers: Record<string, string> = {};
  if (trace.traceparent) {
    headers.traceparent = trace.traceparent;
    if (trace.tracestate) {
      headers.tracestate = trace.tracestate;
    }
  }

  try {
    const client = createPortfolioClient({ baseUrl });
    const { response } = await client.GET('/health/ready', {
      headers,
      parseAs: 'stream',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    // Read the small body instead of cancelling it: the server runtime tees fetch responses, and
    // cancelling one branch does not settle until the timeout, which delayed every page.
    // The client has already read the body of an error answer; reading it twice throws.
    if (!response.bodyUsed) {
      await response.arrayBuffer();
    }
    if (response.status === 200) {
      return 'operational';
    }
    console.warn(`API readiness answered ${response.status}`);
  } catch (error) {
    console.warn(`API readiness call failed: ${error instanceof Error ? error.name : 'unknown'}`);
  }
  return 'unavailable';
}
