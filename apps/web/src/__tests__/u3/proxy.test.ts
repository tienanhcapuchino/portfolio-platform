// @vitest-environment node
import { NextRequest } from 'next/server';
import { isInternalRequest, proxy } from '@/proxy';

afterEach(() => vi.unstubAllEnvs());

const req = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost:3000${path}`, {
    headers: { host: 'localhost:3000', ...headers },
  });

const rewriteOf = (response: Response) => response.headers.get('x-middleware-rewrite');

describe('proxy: language of the path (PS1)', () => {
  it('rewrites an unprefixed path to the English tree without changing the address', () => {
    const response = proxy(req('/projects/x?tag=a'));

    expect(rewriteOf(response)).toBe('http://localhost:3000/en/projects/x?tag=a');
    expect(response.headers.get('x-middleware-request-x-locale')).toBe('en');
  });

  it('rewrites the root to /en', () => {
    expect(rewriteOf(proxy(req('/')))).toBe('http://localhost:3000/en');
  });

  it('leaves Vietnamese paths alone and tells the page the language', () => {
    const response = proxy(req('/vi/projects'));

    expect(rewriteOf(response)).toBeNull();
    expect(response.headers.get('x-middleware-request-x-locale')).toBe('vi');
  });

  it('moves /en and /en/... to the unprefixed address with a 308 and keeps the query', () => {
    const response = proxy(req('/en/projects?tag=a'));

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe('http://localhost:3000/projects?tag=a');
    expect(proxy(req('/en')).headers.get('location')).toBe('http://localhost:3000/');
  });

  it.each([
    '/api/health',
    '/_next/image',
    '/media/a.png',
    '/sitemap.xml',
    '/robots.txt',
    '/icon.svg',
  ])('does not rewrite the neutral path %s', (path) => {
    expect(rewriteOf(proxy(req(path)))).toBeNull();
    expect(proxy(req(path)).status).toBe(200);
  });
});

describe('proxy: the internal wall (SD3)', () => {
  it('answers 404 to a request that came through the tunnel', () => {
    expect(proxy(req('/internal/revalidate', { 'cf-connecting-ip': '1.1.1.1' })).status).toBe(404);
    expect(proxy(req('/internal/revalidate', { 'cf-ray': 'abc' })).status).toBe(404);
  });

  it('answers 404 to a host that is not an internal one', () => {
    expect(proxy(req('/internal/revalidate', { host: 'tienanh2709.id.vn' })).status).toBe(404);
  });

  it('lets the compose network through', () => {
    expect(proxy(req('/internal/revalidate', { host: 'web:3000' })).status).toBe(200);
  });

  it('honours INTERNAL_HOSTS', () => {
    vi.stubEnv('INTERNAL_HOSTS', 'portfolio-web');

    expect(isInternalRequest(req('/internal/x', { host: 'portfolio-web:3000' }))).toBe(true);
    expect(isInternalRequest(req('/internal/x', { host: 'web:3000' }))).toBe(false);
  });

  it('puts the security headers on the 404 as well', () => {
    expect(proxy(req('/internal/x', { host: 'x.example' })).headers.get('X-Frame-Options')).toBe(
      'DENY',
    );
  });
});

describe('proxy: public API of the stacks without a tunnel', () => {
  it('rewrites /api/public/* to the API only when PROXY_PUBLIC_API is on', () => {
    vi.stubEnv('PROXY_PUBLIC_API', '1');
    vi.stubEnv('API_INTERNAL_URL', 'http://api:8080');

    expect(rewriteOf(proxy(req('/api/public/cv.pdf?lang=en')))).toBe(
      'http://api:8080/api/public/cv.pdf?lang=en',
    );
  });

  it('does nothing about it by default', () => {
    expect(rewriteOf(proxy(req('/api/public/cv.pdf?lang=en')))).toBeNull();
  });
});

describe('proxy: Umami in the policy', () => {
  it('adds only the configured origin to script-src and connect-src', () => {
    vi.stubEnv('UMAMI_WEBSITE_ID', 'id');
    vi.stubEnv('UMAMI_SCRIPT_ORIGIN', 'https://stats.example.com/path');

    const policy = proxy(req('/')).headers.get('Content-Security-Policy') ?? '';

    expect(policy).toMatch(/script-src [^;]*https:\/\/stats\.example\.com/);
    expect(policy).toMatch(/connect-src [^;]*https:\/\/stats\.example\.com/);
    expect(policy).not.toContain('/path');
  });
});
