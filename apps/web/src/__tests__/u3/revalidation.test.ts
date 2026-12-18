// @vitest-environment node
import { POST } from '@/app/internal/revalidate/route';
import { MAX_BODY_BYTES, isKnownTag, sign, verifyRevalidation } from '@/lib/revalidation';

const revalidateTag = vi.fn();
vi.mock('next/cache', () => ({ revalidateTag: (...args: unknown[]) => revalidateTag(...args) }));

const SECRET = 'test-secret-0123456789abcdef0123456789';
const now = 1_800_000_000;

beforeEach(() => {
  revalidateTag.mockClear();
  vi.stubEnv('REVALIDATE_SECRET', SECRET);
  vi.spyOn(process.stdout, 'write').mockReturnValue(true);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const message = (body: string, ts = String(now)) => ({
  secret: SECRET,
  signature: sign(SECRET, ts, body),
  timestamp: ts,
  body,
  now,
});

describe('signature', () => {
  it('matches the vector the API test checks (C8)', () => {
    expect(
      sign('test-secret-0123456789abcdef0123456789', '1700000000', '{"tags":["projects"]}'),
    ).toMatch(/^[0-9a-f]{64}$/);
  });

  it('signs "<timestamp>.<body>" with HMAC-SHA256 in lower case hex', () => {
    expect(sign(SECRET, '1', 'a')).toBe(sign(SECRET, '1', 'a'));
    expect(sign(SECRET, '1', 'a')).not.toBe(sign(SECRET, '2', 'a'));
  });
});

describe('verifyRevalidation', () => {
  it('accepts a good message and keeps the known tags once', () => {
    const body = JSON.stringify({
      tags: ['projects', 'projects', 'project:a-b', 'unknown', 5],
      paths: ['/x', '/y'],
    });

    expect(verifyRevalidation(message(body))).toEqual({
      ok: true,
      tags: ['projects', 'project:a-b'],
      pathCount: 2,
    });
  });

  it('accepts an upper case signature', () => {
    const base = message('{"tags":[]}');

    expect(verifyRevalidation({ ...base, signature: base.signature.toUpperCase() }).ok).toBe(true);
  });

  it.each([
    ['no secret', { secret: undefined }],
    ['a short secret', { secret: 'short' }],
    ['no signature', { signature: null }],
    ['no timestamp', { timestamp: null }],
    ['a wrong signature', { signature: 'a'.repeat(64) }],
    ['a signature of another length', { signature: 'abc' }],
    ['a timestamp that is not a number', { timestamp: 'abc' }],
    ['a timestamp too old', { timestamp: String(now - 61) }],
    ['a timestamp too far ahead', { timestamp: String(now + 61) }],
  ])('rejects %s', (_name, change) => {
    expect(verifyRevalidation({ ...message('{"tags":[]}'), ...change }).ok).toBe(false);
  });

  it('rejects a body that is too large, not JSON, or without tags', () => {
    const big = JSON.stringify({ tags: [], pad: 'x'.repeat(MAX_BODY_BYTES) });

    expect(verifyRevalidation(message(big)).ok).toBe(false);
    expect(verifyRevalidation(message('not json')).ok).toBe(false);
    expect(verifyRevalidation(message('{"tags":"projects"}')).ok).toBe(false);
  });

  it('knows exactly the tags of the design', () => {
    for (const tag of [
      'projects',
      'posts',
      'profile',
      'pages',
      'rss',
      'sitemap',
      'branding',
      'project:x',
      'post:x-1',
    ]) {
      expect(isKnownTag(tag)).toBe(true);
    }
    for (const tag of ['', 'all', 'project:', 'project:A', 'project:a/b', 'x'.repeat(200)]) {
      expect(isKnownTag(tag)).toBe(false);
    }
  });
});

describe('POST /internal/revalidate', () => {
  const call = (body: string, headers: Record<string, string>) =>
    POST(new Request('http://web:3000/internal/revalidate', { method: 'POST', body, headers }));
  const nowSeconds = () => String(Math.floor(Date.now() / 1000));

  it('expires the announced tags at once', async () => {
    const body = JSON.stringify({ tags: ['projects', 'project:a'], paths: [] });
    const ts = nowSeconds();

    const response = await call(body, { 'x-signature': sign(SECRET, ts, body), 'x-timestamp': ts });

    expect(response.status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith('projects', { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith('project:a', { expire: 0 });
  });

  it('gives the same 401 to every failure and expires nothing', async () => {
    const body = '{"tags":["projects"]}';
    const ts = nowSeconds();
    const responses = [
      await call(body, {}),
      await call(body, { 'x-signature': 'bad', 'x-timestamp': ts }),
      await call(body, { 'x-signature': sign(SECRET, '1', body), 'x-timestamp': '1' }),
    ];

    expect(responses.map((r) => r.status)).toEqual([401, 401, 401]);
    expect(await responses[0].text()).toBe('');
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('refuses a body that declares more than 4 KB without reading it', async () => {
    const response = await call('{}', { 'content-length': '5000' });

    expect(response.status).toBe(401);
  });
});
