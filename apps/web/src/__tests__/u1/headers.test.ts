// @vitest-environment node
import { NextRequest } from 'next/server';
import { GET } from '@/app/api/health/route';
import robots from '@/app/robots';
import { contentSecurityPolicy } from '@/lib/security-headers';
import { config, proxy } from '@/proxy';

afterEach(() => vi.unstubAllEnvs());

const request = () =>
  new NextRequest('http://localhost:3000/', { headers: { host: 'localhost:3000' } });

const nonceOf = (policy: string) => /'nonce-([^']+)'/.exec(policy)?.[1];

describe('security headers', () => {
  it('puts the full header set on a response in production', () => {
    vi.stubEnv('NODE_ENV', 'production');

    const headers = proxy(request()).headers;

    expect(headers.get('Content-Security-Policy')).toBe(
      `default-src 'self'; script-src 'self' 'nonce-${nonceOf(headers.get('Content-Security-Policy')!)}' https://static.cloudflareinsights.com; ` +
        "style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; " +
        "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; " +
        'report-uri /internal/csp-report',
    );
    expect(headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('Permissions-Policy')).toBe(
      'camera=(), microphone=(), geolocation=(), payment=()',
    );
    expect(headers.get('X-Frame-Options')).toBe('DENY');
  });

  it('uses a new nonce for every request and hands it to the renderer', () => {
    const first = proxy(request());
    const second = proxy(request());

    const nonce = nonceOf(first.headers.get('Content-Security-Policy')!);
    expect(nonce).toBeTruthy();
    expect(nonceOf(second.headers.get('Content-Security-Policy')!)).not.toBe(nonce);
    expect(first.headers.get('x-middleware-request-x-nonce')).toBe(nonce);
  });

  it('never allows eval or websockets in production', () => {
    const policy = contentSecurityPolicy({
      nonce: 'n',
      development: false,
      host: 'localhost:3000',
    });

    expect(policy).not.toContain('unsafe-eval');
    expect(policy).not.toContain('ws:');
  });

  it('lets the Cloudflare Web Analytics beacon load and report in production only', () => {
    const production = contentSecurityPolicy({ nonce: 'n', development: false });
    const development = contentSecurityPolicy({ nonce: 'n', development: true });

    expect(production).toMatch(/script-src [^;]*https:\/\/static\.cloudflareinsights\.com/);
    expect(production).toMatch(/connect-src [^;]*https:\/\/cloudflareinsights\.com/);
    expect(development).not.toContain('cloudflareinsights');
  });

  it('allows eval and the same host websocket for the development server', () => {
    const policy = contentSecurityPolicy({ nonce: 'n', development: true, host: 'localhost:3000' });

    expect(policy).toContain("'unsafe-eval'");
    expect(policy).toContain("connect-src 'self' ws://localhost:3000;");
  });

  it('ignores a host header that could change the policy', () => {
    const policy = contentSecurityPolicy({
      nonce: 'n',
      development: true,
      host: 'x; script-src *',
    });

    expect(policy).toContain("connect-src 'self';");
    expect(policy).not.toContain('*');
  });

  it('covers every path but the static files of the framework', () => {
    expect(config.matcher).toEqual(['/((?!_next/static|_next/image).*)']);
  });
});

describe('web endpoints', () => {
  it('answers its own liveness without calling anything', async () => {
    const response = GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'healthy' });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('allows crawlers', () => {
    expect(robots().rules).toEqual({
      userAgent: '*',
      allow: '/',
      disallow: ['/internal/', '/api/'],
    });
    expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  });
});
