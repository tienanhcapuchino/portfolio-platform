/** Security headers of the public web application (single place of definition). */
export interface PolicyOptions {
  readonly nonce: string;
  readonly development: boolean;
  /** Host header of the request, only used by the development server's websocket. */
  readonly host?: string | null;
  /** Origin of the Umami script, when it is switched on (PS27); it is also where the counts go. */
  readonly umamiOrigin?: string | null;
  /** The contact feature is on: Cloudflare Turnstile may load its script and its frame (NFR3.1). */
  readonly turnstile?: boolean;
}

/** Where the browser sends a violation of this policy (U6); the admin sends its own to the same route. */
export const CSP_REPORT_URI = '/internal/csp-report';

export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';

/** Cloudflare Web Analytics (named in the privacy policy): the edge adds the beacon, which reports to a second origin. */
export const ANALYTICS_SCRIPT_ORIGIN = 'https://static.cloudflareinsights.com';
export const ANALYTICS_REPORT_ORIGIN = 'https://cloudflareinsights.com';

export function contentSecurityPolicy({
  nonce,
  development,
  host,
  umamiOrigin,
  turnstile,
}: PolicyOptions): string {
  const script = ["'self'", `'nonce-${nonce}'`];
  const connect = ["'self'"];
  const frame: string[] = [];
  if (turnstile) {
    script.push(TURNSTILE_ORIGIN);
    frame.push(`frame-src 'self' ${TURNSTILE_ORIGIN}`);
  }
  if (umamiOrigin) {
    script.push(umamiOrigin);
    connect.push(umamiOrigin);
  }
  if (!development) {
    script.push(ANALYTICS_SCRIPT_ORIGIN);
    connect.push(ANALYTICS_REPORT_ORIGIN);
  }
  if (development) {
    // The development server needs eval and a websocket; a production build never gets either.
    script.push("'unsafe-eval'");
    if (host && /^[a-z0-9.\-[\]:]+$/i.test(host)) {
      connect.push(`ws://${host}`);
    }
  }
  return [
    "default-src 'self'",
    `script-src ${script.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connect.join(' ')}`,
    ...frame,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `report-uri ${CSP_REPORT_URI}`,
  ].join('; ');
}

export const staticSecurityHeaders: Readonly<Record<string, string>> = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Frame-Options': 'DENY',
};
