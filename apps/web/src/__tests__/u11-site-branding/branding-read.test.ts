// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  BRANDING_TAGS,
  BRANDING_TIMEOUT_MS,
  WARNING_INTERVAL_MS,
  getPublicBranding,
  resetBrandingWarnings,
} from '@/lib/api/branding';
import { SAFE_REVALIDATE_SECONDS } from '@/lib/api/api-fetch';
import { defaultBranding, parsePublicBranding, themeOf } from '@/lib/branding/model';
import type { Logger } from '@/lib/logger';

const image = (path: string) => ({ path, width: 256, height: 64, alt: null });

const answer = {
  siteName: 'Tien Anh',
  copyrightText: '© {year} {name}',
  logoDisplayMode: 'besideName',
  favicon: { path: '/api/public/media/f.webp', width: 256, height: 256, alt: null },
  public: { theme: 'blueprint', logo: { light: image('/api/public/media/l.webp'), dark: null } },
  admin: { theme: 'workshop', logo: null },
};

const json = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    ...init,
  });

const withFavicon = (change: object) => ({ ...answer, favicon: { ...answer.favicon, ...change } });

const withAdminLogo = (logo: unknown) => ({ ...answer, admin: { theme: 'workshop', logo } });

interface Line {
  readonly level: string;
  readonly msg: string;
  readonly fields: Record<string, unknown> | undefined;
}

function recorder() {
  const lines: Line[] = [];
  const log: Logger = { log: (level, msg, fields) => lines.push({ level, msg, fields }) };
  return { lines, log };
}

const read = (
  fetchImpl: typeof fetch,
  log: Logger,
  now: () => number = () => 0,
  locale: 'en' | 'vi' = 'en',
) => getPublicBranding(locale, { fetchImpl, baseUrl: () => 'http://api.test', log, now });

const failing = async () => new Response('', { status: 500 });

beforeEach(() => resetBrandingWarnings());
afterEach(() => vi.restoreAllMocks());

describe('the read of the look of the site (D-P3, D-R1, D-R2)', () => {
  it('reads once, with the language, the tags, the lifetime and a one second limit', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const fetchImpl = vi.fn(async () => json(answer));
    const { lines, log } = recorder();

    const result = await read(fetchImpl, log, undefined, 'vi');

    expect(result).toEqual(answer);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit & { next: { tags: string[]; revalidate: number } },
    ];
    expect(url).toBe('http://api.test/api/public/branding?lang=vi');
    expect(init.next).toEqual({ tags: ['branding', 'profile'], revalidate: 60 });
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(timeout).toHaveBeenCalledWith(1000);
    expect(BRANDING_TIMEOUT_MS).toBe(1000);
    expect(BRANDING_TAGS).toEqual(['branding', 'profile']);
    expect(lines).toEqual([]);
  });

  it('keeps the lifetime of the data cache at or under five minutes', () => {
    expect(SAFE_REVALIDATE_SECONDS).toBe(60);
    expect(SAFE_REVALIDATE_SECONDS).toBeLessThanOrEqual(300);
  });

  const html = async () =>
    new Response('<html></html>', { headers: { 'content-type': 'text/html' } });
  const brokenJson = async () =>
    new Response('<html>', { headers: { 'content-type': 'application/json' } });
  const timedOut = () => Promise.reject(new DOMException('timed out', 'TimeoutError'));

  it.each([
    ['a failed connection', () => Promise.reject(new TypeError('fetch failed')), 'error'],
    ['a wait over the limit', timedOut, 'timeout'],
    ['a 503', async () => new Response('down', { status: 503 }), 'status 503'],
    ['a 404', async () => new Response('', { status: 404 }), 'status 404'],
    ['a 429', async () => new Response('', { status: 429 }), 'status 429'],
    ['an answer that is not JSON', html, 'not json'],
    ['a JSON type with a body that is not JSON', brokenJson, 'not json'],
    ['an answer that does not match the schema', async () => json({ siteName: 5 }), 'schema'],
  ])('gives null for %s, without a second try', async (_name, behaviour, reason) => {
    const fetchImpl = vi.fn(behaviour as unknown as typeof fetch);
    const { lines, log } = recorder();

    await expect(read(fetchImpl, log)).resolves.toBeNull();

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      level: 'warn',
      fields: { reason, timeoutMs: 1000, suppressedCount: 0 },
    });
  });

  it('never throws: whatever fails, the page is drawn with the defaults', async () => {
    const { log } = recorder();

    const result = await read(() => Promise.reject(new Error('boom')), log);

    expect(result).toBeNull();
  });

  it('does not write the body of a failed answer into the log', async () => {
    const { lines, log } = recorder();

    await read(async () => new Response('secret-token-123 password', { status: 500 }), log);

    expect(JSON.stringify(lines)).not.toMatch(/secret-token|password/);
  });

  it('is not the apiFetch of the content: no breaker, no retry, no last good answer', () => {
    const source = readFileSync(
      fileURLToPath(new URL('../../lib/api/branding.ts', import.meta.url)),
      'utf8',
    );

    expect(source).not.toMatch(/import\s*\{[^}]*\bapiFetch\b[^}]*\}/);
    expect(source).not.toMatch(/lastGood|breaker/i);
  });
});

describe('the warning when the defaults are used (D-O3)', () => {
  it('is written once a minute and counts what it left out', async () => {
    const { lines, log } = recorder();
    let clock = 1_000_000;

    await read(failing, log, () => clock);
    await read(failing, log, () => clock + 1);
    await read(failing, log, () => clock + 30_000);
    expect(lines).toHaveLength(1);

    clock += WARNING_INTERVAL_MS;
    await read(failing, log, () => clock);

    expect(lines).toHaveLength(2);
    expect(lines[1]?.fields).toMatchObject({ suppressedCount: 2 });
  });

  it('writes nothing while the answer is good', async () => {
    const { lines, log } = recorder();

    await read(async () => json(answer), log);
    await read(async () => json(answer), log);

    expect(lines).toEqual([]);
  });
});

describe('the answer as the web accepts it', () => {
  it('copies only the fields of the schema', () => {
    const parsed = parsePublicBranding({ ...answer, version: 4, extra: 'x' });

    expect(parsed).toEqual(answer);
    expect(parsed).not.toHaveProperty('version');
  });

  it('takes a missing copyright, favicon or logo as none', () => {
    const parsed = parsePublicBranding({
      siteName: 'A',
      logoDisplayMode: 'replacesName',
      public: { theme: 'safety' },
      admin: { theme: 'workshop', logo: null },
    });

    expect(parsed).toMatchObject({
      copyrightText: null,
      favicon: null,
      public: { theme: 'safety', logo: null },
    });
  });

  it.each([
    ['not an object', 'x'],
    ['no site name', { ...answer, siteName: '  ' }],
    ['a site name that is not text', { ...answer, siteName: 4 }],
    ['a non-text closing title', { ...answer, closingTitle: false }],
    ['a non-text closing paragraph', { ...answer, closingText: 3 }],
    ['a copyright that is not text', { ...answer, copyrightText: 4 }],
    ['a display mode of nobody', { ...answer, logoDisplayMode: 'beside' }],
    ['an image of another host', withFavicon({ path: 'https://x.test/a.webp' })],
    ['an image at a protocol relative address', withFavicon({ path: '//x.test/a.webp' })],
    ['an image at a script address', withFavicon({ path: 'javascript:alert(1)' })],
    ['an image of no width', withFavicon({ width: 0 })],
    ['an image of a fractional height', withFavicon({ height: 1.5 })],
    ['an alt that is not text', withFavicon({ alt: 3 })],
    ['a public site that is not an object', { ...answer, public: 'blueprint' }],
    ['a theme that is not text', { ...answer, admin: { theme: 3, logo: null } }],
    ['a logo that is not an object', withAdminLogo('x')],
    ['a logo without the light image', withAdminLogo({ dark: null })],
  ])('refuses %s', (_name, body) => {
    expect(parsePublicBranding(body)).toBeNull();
  });

  it('knows no theme but its own five: any other value is the default theme, never CSS', () => {
    expect(themeOf({ theme: 'blueprint' })).toBe('blueprint');
    expect(themeOf({ theme: 'safety' })).toBe('safety');
    expect(themeOf({ theme: 'x" onload="alert(1)' })).toBe('workshop');
    expect(themeOf({ theme: '' })).toBe('workshop');
    expect(themeOf(null)).toBe('workshop');
    expect(themeOf(undefined)).toBe('workshop');
  });

  it('has defaults equal to the look before U11', () => {
    expect(defaultBranding('Portfolio')).toEqual({
      siteName: 'Portfolio',
      copyrightText: null,
      logoDisplayMode: 'besideName',
      favicon: null,
      public: { theme: 'workshop', logo: null },
      admin: { theme: 'workshop', logo: null },
    });
  });
});
