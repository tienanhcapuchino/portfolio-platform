// @vitest-environment node
import {
  ApiUnavailableError,
  BREAKER_FAILURES,
  BREAKER_OPEN_MS,
  LAST_GOOD_MAX,
  createApiClient,
} from '@/lib/api/api-fetch';
import { createLogger } from '@/lib/logger';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

function setup(
  responses: (() => Response | Promise<Response>)[] | (() => Response | Promise<Response>),
) {
  const lines: string[] = [];
  const calls: {
    url: string;
    init: RequestInit & { next?: { tags: string[]; revalidate: number } };
  }[] = [];
  let clock = 1000;
  let index = 0;
  const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init as never });
    const next = Array.isArray(responses)
      ? responses[Math.min(index, responses.length - 1)]
      : responses;
    index += 1;
    return next();
  });
  const client = createApiClient({
    fetchImpl: fetchImpl as unknown as typeof fetch,
    now: () => clock,
    sleep: async (ms) => {
      clock += ms;
    },
    baseUrl: () => 'http://api',
    log: createLogger({ write: (line) => lines.push(line), minimumLevel: 'debug' }),
  });
  return { client, calls, lines, advance: (ms: number) => (clock += ms), fetchImpl };
}

const opts = { tags: ['profile'], route: '/' };

describe('apiFetch', () => {
  it('returns the data with the cache tags and the safe lifetime', async () => {
    const { client, calls } = setup(() => json({ a: 1 }));

    const result = await client.apiFetch<{ a: number }>('/x', opts);

    expect(result).toEqual({ kind: 'ok', data: { a: 1 }, stale: false });
    expect(calls[0].url).toBe('http://api/x');
    expect(calls[0].init.next).toEqual({ tags: ['profile'], revalidate: 60 });
  });

  it('repeats once after a failure and says so in the log', async () => {
    const { client, calls, lines } = setup([() => json({}, 500), () => json({ a: 2 })]);

    const result = await client.apiFetch('/x', opts);

    expect(result.kind).toBe('ok');
    expect(calls).toHaveLength(2);
    expect(lines.some((line) => line.includes('"outcome":"retry"'))).toBe(true);
  });

  it('treats a 404 as an answer and forgets the last good one', async () => {
    const { client } = setup([() => json({ a: 1 }), () => json({}, 404), () => json({}, 500)]);
    await client.apiFetch('/x', opts);

    expect(await client.apiFetch('/x', opts)).toEqual({ kind: 'not-found' });
    expect(client.state.failures).toBe(0);
    expect(client.state.lastGoodCount).toBe(0);
    await expect(client.apiFetch('/x', opts)).rejects.toBeInstanceOf(ApiUnavailableError);
  });

  it('serves the last good answer when the API fails', async () => {
    const { client } = setup([() => json({ a: 1 }), () => json({}, 503)]);
    await client.apiFetch('/x', opts);

    expect(await client.apiFetch('/x', opts)).toEqual({ kind: 'ok', data: { a: 1 }, stale: true });
  });

  it('throws when it fails and has nothing kept', async () => {
    const { client } = setup(() => {
      throw new TypeError('boom');
    });

    await expect(client.apiFetch('/never', opts)).rejects.toThrow(/unavailable/i);
  });

  it('does not count a refused call (4xx) as an outage and does not repeat it', async () => {
    const { client, calls } = setup(() => json({}, 400));

    await expect(client.apiFetch('/x', opts)).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(calls).toHaveLength(1);
    expect(client.state.failures).toBe(0);
  });

  it('opens the breaker after five failed reads and tries again after ten seconds', async () => {
    const { client, fetchImpl, advance } = setup(() => json({}, 500));
    for (let i = 0; i < BREAKER_FAILURES; i++) {
      await client.apiFetch('/x', opts).catch(() => undefined);
    }
    expect(client.state.open).toBe(true);

    const callsBefore = fetchImpl.mock.calls.length;
    await expect(client.apiFetch('/x', opts)).rejects.toBeInstanceOf(ApiUnavailableError);
    expect(fetchImpl.mock.calls.length).toBe(callsBefore);

    advance(BREAKER_OPEN_MS + 1);
    await client.apiFetch('/x', opts).catch(() => undefined);
    expect(fetchImpl.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('closes the breaker when the trial works', async () => {
    const responses = [() => json({}, 500)];
    const { client, advance } = setup(() => responses[0]());
    for (let i = 0; i < BREAKER_FAILURES; i++) {
      await client.apiFetch('/x', opts).catch(() => undefined);
    }
    advance(BREAKER_OPEN_MS + 1);
    responses[0] = () => json({ ok: true });

    expect((await client.apiFetch('/x', opts)).kind).toBe('ok');
    expect(client.state.open).toBe(false);
  });

  it('keeps at most the limit of last good answers', async () => {
    const { client } = setup(() => json({ a: 1 }));
    for (let i = 0; i < LAST_GOOD_MAX + 5; i++) {
      await client.apiFetch(`/x/${i}`, opts);
    }

    expect(client.state.lastGoodCount).toBe(LAST_GOOD_MAX);
  });

  it('sends a traceparent only when it is given', async () => {
    const { client, calls } = setup(() => json({}));
    await client.apiFetch('/x', {
      ...opts,
      traceparent: '00-' + 'a'.repeat(32) + '-' + 'b'.repeat(16) + '-01',
    });

    expect((calls[0].init.headers as Record<string, string>).traceparent).toMatch(/^00-/);
  });

  it('never writes the address query or a body into the log', async () => {
    const { client, lines } = setup(() => json({ secret: 'body-value' }, 500));
    await client.apiFetch('/x?utm_campaign=abc', opts).catch(() => undefined);

    const text = lines.join('\n');
    expect(text).not.toContain('utm_campaign');
    expect(text).not.toContain('body-value');
    expect(text).toContain('"apiDurationMs"');
  });
});
