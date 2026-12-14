import { logger } from '@/lib/logger';
import {
  isReportContentType,
  MAX_REPORT_BYTES,
  parseViolations,
  ReportCounter,
  sourceOf,
} from '@/lib/csp-report';

export const dynamic = 'force-dynamic';

const counter = new ReportCounter();
const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** Reads the body up to `MAX_REPORT_BYTES`; null when it is larger. The rest of a large body is never read. */
async function readLimited(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) {
    return '';
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    size += value.byteLength;
    if (size > MAX_REPORT_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

/**
 * Where the browsers of the site and of the admin send a CSP violation (U6, NFR6.11). It answers 204 to every report it
 * accepts and to every report over the limit of a source (those are dropped without a line); a body that is too large is 413
 * and another media type is 415. A report is logged at Information with the broken directive, the blocked origin and the
 * path of the page, and nothing else. This path is the one place under `/internal` that the tunnel may reach (proxy.ts).
 */
export async function POST(request: Request): Promise<Response> {
  if (!isReportContentType(request.headers.get('content-type'))) {
    return new Response(null, { status: 415, headers: NO_STORE });
  }
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > MAX_REPORT_BYTES) {
    return new Response(null, { status: 413, headers: NO_STORE });
  }
  if (!counter.take(sourceOf(request.headers), Date.now())) {
    return new Response(null, { status: 204, headers: NO_STORE });
  }
  const body = await readLimited(request);
  if (body === null) {
    return new Response(null, { status: 413, headers: NO_STORE });
  }
  for (const violation of parseViolations(body)) {
    logger().log('info', 'csp violation', {
      route: '/internal/csp-report',
      status: 204,
      directive: violation.directive,
      blocked: violation.blocked,
      page: violation.page,
    });
  }
  return new Response(null, { status: 204, headers: NO_STORE });
}
