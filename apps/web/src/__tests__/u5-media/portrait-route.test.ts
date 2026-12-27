import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/public/media/[file]/route';
import { portraitSrcSet } from '@/lib/media/portrait';

const file = '10000000-0000-4000-9000-000000000001.webp';
const read = (name: string) =>
  GET(new Request('https://site.test/x'), { params: Promise.resolve({ file: name }) });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('the originals the image optimizer asks the web for', () => {
  it('hands on the file of the api with its type and cache time', async () => {
    vi.stubEnv('API_INTERNAL_URL', 'http://api.test:8080');
    const fetched = vi.fn<(url: string) => Promise<Response>>(async () => {
      return new Response('bytes', {
        headers: {
          'Content-Type': 'image/webp',
          'Cache-Control': 'public, max-age=9',
          'X-In': '1',
        },
      });
    });
    vi.stubGlobal('fetch', fetched);

    const answer = await read(file);

    expect(fetched.mock.calls[0]![0]).toBe(`http://api.test:8080/api/public/media/${file}`);
    expect(answer.status).toBe(200);
    expect(answer.headers.get('Content-Type')).toBe('image/webp');
    expect(answer.headers.get('Cache-Control')).toBe('public, max-age=9');
    expect(answer.headers.get('X-In')).toBeNull();
    expect(await answer.text()).toBe('bytes');
  });

  it.each(['..', 'a.webp', '../projects', file.replace('.webp', '.png'), `${file}?x=1`])(
    'asks the api for nothing but a library file (%s)',
    async (name) => {
      const fetched = vi.fn();
      vi.stubGlobal('fetch', fetched);
      expect((await read(name)).status).toBe(404);
      expect(fetched).not.toHaveBeenCalled();
    },
  );

  it('keeps the refusal of the api, and answers 503 when it is away', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 404 }));
    expect((await read(file)).status).toBe(404);
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('down');
    });
    expect((await read(file)).status).toBe(503);
  });
});

describe('the small copies of the portrait', () => {
  it.each(['/media/avatar.jpg', 'https://x.test/a.webp', '/api/public/media/a.webp'])(
    'has none for an address outside the library (%s)',
    (path) => {
      expect(portraitSrcSet(path)).toBeUndefined();
    },
  );
});
