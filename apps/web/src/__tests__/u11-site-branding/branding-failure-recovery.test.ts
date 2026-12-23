// @vitest-environment node
import { getPublicBranding, resetBrandingWarnings } from '@/lib/api/branding';
import type { Logger } from '@/lib/logger';

const image = (path: string) => ({ path, width: 256, height: 64, alt: null });

const answer = {
  siteName: 'Tien Anh',
  copyrightText: '© {year} {name}',
  logoDisplayMode: 'besideName',
  favicon: null,
  public: { theme: 'blueprint', logo: { light: image('/api/public/media/l.webp'), dark: null } },
  admin: { theme: 'workshop', logo: null },
};

const ok = () =>
  new Response(JSON.stringify(answer), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });

const log: Logger = { log: () => undefined };

const read = (fetchImpl: typeof fetch) =>
  getPublicBranding('en', { fetchImpl, baseUrl: () => 'http://api.test', log, now: () => 0 });

beforeEach(() => resetBrandingWarnings());

describe('a failed read does not stay (NFR22.10)', () => {
  it('gives null for the failure, and the next read that works gives the saved look', async () => {
    let call = 0;
    const fetchImpl = vi.fn(async () => (++call === 1 ? new Response('', { status: 503 }) : ok()));

    const first = await read(fetchImpl as unknown as typeof fetch);
    const second = await read(fetchImpl as unknown as typeof fetch);
    const third = await read(fetchImpl as unknown as typeof fetch);

    expect(first).toBeNull();
    expect(second).toEqual(answer);
    expect(third).toEqual(answer);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('turns every kind of failure into null outside the fetch, so no default is a value under the tag', async () => {
    const failures: Array<() => Promise<Response>> = [
      async () => new Response('', { status: 500 }),
      async () =>
        new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } }),
      async () =>
        new Response('{', { status: 200, headers: { 'content-type': 'application/json' } }),
      async () =>
        new Response('{"x":1}', { status: 200, headers: { 'content-type': 'application/json' } }),
      async () => {
        throw new TypeError('fetch failed');
      },
    ];

    for (const failure of failures) {
      await expect(read(vi.fn(failure) as unknown as typeof fetch)).resolves.toBeNull();
    }
  });

  it('sends no instruction to keep a failed answer: the read has the tags and the lifetime only for the fetch', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 500 }));

    await read(fetchImpl as unknown as typeof fetch);

    const init = (fetchImpl.mock.calls[0] as unknown as [string, Record<string, unknown>])[1];
    expect(init).not.toHaveProperty('cache', 'force-cache');
    expect(init.next).toEqual({ tags: ['branding', 'profile'], revalidate: 60 });
  });
});

describe('the wait of one second (NFR22.1)', () => {
  // AbortSignal.timeout runs on a timer inside Node that fake timers do not move, so the wait is real: about one second.
  it('aborts a read that does not answer in a second, with the real signal, and gives null', async () => {
    let aborted = false;
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            aborted = true;
            reject(init.signal?.reason);
          });
        }),
    );
    const started = Date.now();

    const result = await read(fetchImpl as unknown as typeof fetch);

    const waited = Date.now() - started;
    expect(result).toBeNull();
    expect(aborted).toBe(true);
    expect(waited).toBeGreaterThanOrEqual(900);
    expect(waited).toBeLessThan(2500);
  }, 8000);

  it('does not ask again after the wait ran out', async () => {
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );

    await read(fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
  }, 8000);
});
