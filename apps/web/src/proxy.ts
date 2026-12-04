import { NextResponse, type NextRequest } from 'next/server';
import { contentSecurityPolicy, staticSecurityHeaders } from '@/lib/security-headers';

/** Gives every request a fresh script nonce and puts the security headers on every response. */
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const policy = contentSecurityPolicy({
    nonce,
    development: process.env.NODE_ENV !== 'production',
    host: request.headers.get('host'),
  });

  // Next.js reads the policy of the request to put the nonce on the scripts it renders.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', policy);
  for (const [name, value] of Object.entries(staticSecurityHeaders)) {
    response.headers.set(name, value);
  }
  return response;
}

export const config = { matcher: '/:path*' };
