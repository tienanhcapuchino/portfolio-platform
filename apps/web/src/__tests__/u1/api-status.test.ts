// @vitest-environment node
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { getApiStatus } from '@/lib/api-status';

const base = 'http://api.test';
const ready = `${base}/health/ready`;
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

describe('getApiStatus', () => {
  it('reports operational when readiness answers 200', async () => {
    server.use(http.get(ready, () => HttpResponse.json({ status: 'healthy', checks: [] })));

    await expect(getApiStatus({}, base)).resolves.toBe('operational');
  });

  it.each([204, 404, 500, 503])('reports unavailable for status %i', async (status) => {
    server.use(http.get(ready, () => new HttpResponse(null, { status })));

    await expect(getApiStatus({}, base)).resolves.toBe('unavailable');
  });

  it.each([
    [503, { status: 'unhealthy', checks: [{ name: 'database', status: 'unhealthy' }] }],
    [500, { type: 'about:blank', title: 'Internal Server Error', status: 500 }],
  ])('logs the status code of a %i answer that carries a JSON body', async (status, body) => {
    server.use(http.get(ready, () => HttpResponse.json(body, { status })));

    await expect(getApiStatus({}, base)).resolves.toBe('unavailable');
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(`API readiness answered ${status}`);
  });

  it('reports unavailable on a network error without throwing', async () => {
    server.use(http.get(ready, () => HttpResponse.error()));

    await expect(getApiStatus({}, base)).resolves.toBe('unavailable');
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('failed'));
  });

  it('gives up after the timeout', async () => {
    server.use(
      http.get(ready, async () => {
        await delay(1000);
        return HttpResponse.json({});
      }),
    );
    const started = Date.now();

    await expect(getApiStatus({}, base, 50)).resolves.toBe('unavailable');
    expect(Date.now() - started).toBeLessThan(900);
  });

  it('answers at once when another reader still holds a copy of the body', async () => {
    // Next.js and React copy fetch responses by teeing the body. Cancelling one branch of a tee
    // only settles when the other one is cancelled too, which held every page back until the
    // timeout.
    const copies: ReadableStream[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        const [mine, theirs] = new Response('{"status":"healthy"}').body!.tee();
        copies.push(theirs);
        return new Response(mine, { status: 200 });
      }),
    );
    const started = Date.now();

    await expect(getApiStatus({}, base, 3000)).resolves.toBe('operational');
    expect(Date.now() - started).toBeLessThan(1000);
    expect(copies).toHaveLength(1);
  });

  it('forwards the trace context of the visitor request', async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.get(ready, ({ request }) => {
        seen.push(request.headers.get('traceparent'), request.headers.get('tracestate'));
        return HttpResponse.json({});
      }),
    );

    await getApiStatus({ traceparent: '00-abc-def-01', tracestate: 'vendor=1' }, base);
    await getApiStatus({ traceparent: null, tracestate: 'orphan=1' }, base);

    expect(seen).toEqual(['00-abc-def-01', 'vendor=1', null, null]);
  });

  it('takes the API address from the environment', async () => {
    vi.stubEnv('API_INTERNAL_URL', 'http://internal.test:8080');
    server.use(http.get('http://internal.test:8080/health/ready', () => HttpResponse.json({})));

    await expect(getApiStatus()).resolves.toBe('operational');
  });
});
