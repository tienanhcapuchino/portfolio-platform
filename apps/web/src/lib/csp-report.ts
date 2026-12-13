/**
 * The reports a browser sends when the Content Security Policy blocks something (U6, NFR6.11). The route that takes them
 * is open to the internet, so everything here is defensive: a body is read up to a fixed size, a source may send only a few
 * reports a minute, and only a few short, safe fields of a report are kept (a directive, the host that was blocked, the path
 * of the page): never a query string, a fragment, a script sample or a cookie.
 */

export const CSP_REPORT_PATH = '/internal/csp-report';
/** The largest body that is read (8 KiB). */
export const MAX_REPORT_BYTES = 8 * 1024;
/** Reports taken from one source in one window; the rest are dropped without a log line. */
export const MAX_REPORTS_PER_WINDOW = 30;
export const REPORT_WINDOW_MS = 60_000;
/** Sources the counter remembers; when it is full, the windows that are over are dropped first. */
const MAX_SOURCES = 2000;
/** The most reports of one body that are logged (a batch of `application/reports+json`). */
export const MAX_REPORTS_PER_BODY = 10;

export const REPORT_CONTENT_TYPES = ['application/csp-report', 'application/reports+json'] as const;

/** True for the two media types a browser uses for a CSP report; parameters such as `charset` are ignored. */
export function isReportContentType(header: string | null): boolean {
  const type = (header ?? '').split(';')[0]?.trim().toLowerCase();
  return type === 'application/csp-report' || type === 'application/reports+json';
}

export interface Violation {
  /** The directive that was broken, e.g. `img-src`. */
  readonly directive: string;
  /** The origin that was blocked (`https://x.test`), a keyword (`inline`, `eval`) or empty. */
  readonly blocked: string;
  /** The path of the page, without a query string or a fragment. */
  readonly page: string;
}

const clean = (value: unknown, max = 120): string =>
  typeof value === 'string' ? value.replace(/[^\x21-\x7e]/g, '').slice(0, max) : '';

/** `https://host/path?x#y` is reduced to its origin; a keyword such as `inline` is kept as it is; the rest is empty. */
export function originOf(value: unknown): string {
  const text = clean(value, 300);
  if (text === '' || (typeof value === 'string' && /\s/.test(value.trim()))) {
    return '';
  }
  try {
    const url = new URL(text);
    return url.origin === 'null' ? clean(url.protocol) : url.origin;
  } catch {
    return /^[a-z-]{1,20}$/.test(text) ? text : '';
  }
}

/** The path of an address without its query string and fragment. */
export function pathOf(value: unknown): string {
  const text = clean(value, 300);
  try {
    return clean(new URL(text).pathname, 100);
  } catch {
    return '';
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function fromLegacy(body: Record<string, unknown>): Violation | null {
  const report = body['csp-report'];
  if (!isRecord(report)) {
    return null;
  }
  const directive =
    clean(report['effective-directive'] ?? report['violated-directive'], 60).split(' ')[0] ?? '';
  return {
    directive,
    blocked: originOf(report['blocked-uri']),
    page: pathOf(report['document-uri']),
  };
}

function fromReportingApi(entry: unknown): Violation | null {
  if (!isRecord(entry) || entry.type !== 'csp-violation' || !isRecord(entry.body)) {
    return null;
  }
  const body = entry.body;
  return {
    directive: clean(body.effectiveDirective ?? body.violatedDirective, 60).split(' ')[0] ?? '',
    blocked: originOf(body.blockedURL),
    page: pathOf(body.documentURL),
  };
}

/** The violations of a body, at most `MAX_REPORTS_PER_BODY`; an unreadable body gives none. */
export function parseViolations(text: string): Violation[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  const found: (Violation | null)[] = Array.isArray(parsed)
    ? parsed.slice(0, MAX_REPORTS_PER_BODY).map(fromReportingApi)
    : isRecord(parsed)
      ? [fromLegacy(parsed)]
      : [];
  return found.filter((item): item is Violation => item !== null && item.directive !== '');
}

/** How many reports each source may still send in the window; kept in memory only. */
export class ReportCounter {
  private readonly windows = new Map<string, { start: number; count: number }>();

  constructor(
    private readonly limit = MAX_REPORTS_PER_WINDOW,
    private readonly windowMs = REPORT_WINDOW_MS,
  ) {}

  /** True while the source is within its limit; this call counts as one report. */
  take(source: string, now: number): boolean {
    const current = this.windows.get(source);
    if (!current || now - current.start >= this.windowMs) {
      if (this.windows.size >= MAX_SOURCES) {
        this.sweep(now);
      }
      if (this.windows.size >= MAX_SOURCES && !current) {
        // Full of live windows: a new source is let through without being remembered, so memory stays bounded.
        return true;
      }
      this.windows.set(source, { start: now, count: 1 });
      return true;
    }
    current.count += 1;
    return current.count <= this.limit;
  }

  private sweep(now: number): void {
    for (const [source, window] of this.windows) {
      if (now - window.start >= this.windowMs) {
        this.windows.delete(source);
      }
    }
  }

  get size(): number {
    return this.windows.size;
  }
}

/**
 * The source of a request for the counter: the address Cloudflare saw. `x-forwarded-for` is set by the caller, so it is
 * never trusted: without `cf-connecting-ip` every request shares one `unknown` bucket, which a caller cannot rotate to
 * get around the limit.
 */
export function sourceOf(headers: Headers): string {
  return headers.get('cf-connecting-ip')?.trim().slice(0, 64) || 'unknown';
}
