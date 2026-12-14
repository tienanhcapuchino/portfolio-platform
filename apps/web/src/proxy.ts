import { NextResponse, type NextRequest } from 'next/server';
import { apiBaseUrl, features, internalHosts, proxyPublicApi, umami } from '@/lib/config';
import { isNeutralPath, localeOfPath } from '@/lib/locale-path';
import { CSP_REPORT_PATH } from '@/lib/csp-report';
import { contentSecurityPolicy, staticSecurityHeaders } from '@/lib/security-headers';

export const LOCALE_HEADER = 'x-locale';

/**
 * Runs before every page: a new script nonce and the security headers (SD1), the language of the
 * path (PS1: `/x` is rewritten to `/en/x`, `/en/x` is moved to `/x`), the public API of the
 * stacks that have no tunnel, and the wall around `/internal/*` (SD3).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy({
    nonce,
    development: process.env.NODE_ENV !== 'production',
    host: request.headers.get('host'),
    umamiOrigin: umami()?.origin,
    turnstile: features().contact,
  });

  const withHeaders = (response: NextResponse) => {
    response.headers.set('Content-Security-Policy', policy);
    for (const [name, value] of Object.entries(staticSecurityHeaders)) {
      response.headers.set(name, value);
    }
    return response;
  };

  // The one path under /internal that a browser reaches through the tunnel: the CSP reports of the site and of the admin
  // (U6). It takes only a small POST and does nothing else; every other /internal path keeps the wall below.
  if (pathname === CSP_REPORT_PATH) {
    return withHeaders(NextResponse.next());
  }

  if (pathname === '/internal' || pathname.startsWith('/internal/')) {
    if (!isInternalRequest(request)) {
      // The same answer as a path that does not exist.
      return withHeaders(new NextResponse('Not Found', { status: 404 }));
    }
    return withHeaders(NextResponse.next());
  }

  if (proxyPublicApi() && pathname.startsWith('/api/public/')) {
    return withHeaders(NextResponse.rewrite(new URL(`${apiBaseUrl()}${pathname}${search}`)));
  }

  if (pathname === '/en' || pathname.startsWith('/en/')) {
    // English has no prefix: one address for one page.
    const target = request.nextUrl.clone();
    target.pathname = pathname === '/en' ? '/' : pathname.slice(3);
    return withHeaders(NextResponse.redirect(target, 308));
  }

  const locale = localeOfPath(pathname);
  // Next.js reads the policy of the request to put the nonce on the scripts it renders.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', policy);
  requestHeaders.set(LOCALE_HEADER, locale);

  if (isNeutralPath(pathname) || locale === 'vi') {
    return withHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  const target = request.nextUrl.clone();
  target.pathname = pathname === '/' ? '/en' : `/en${pathname}`;
  return withHeaders(NextResponse.rewrite(target, { request: { headers: requestHeaders } }));
}

/**
 * Only the compose network may reach /internal/*: a host that is not one of INTERNAL_HOSTS, or a
 * request that carries a Cloudflare header, came through the tunnel and gets a 404 (NFR6.29).
 */
export function isInternalRequest(request: NextRequest): boolean {
  if (request.headers.has('cf-connecting-ip') || request.headers.has('cf-ray')) {
    return false;
  }
  const host = (request.headers.get('host') ?? '').toLowerCase().replace(/:\d+$/, '');
  return internalHosts().includes(host);
}

// The static files of the framework do not need the policy and would only use CPU.
export const config = { matcher: ['/((?!_next/static|_next/image).*)'] };
