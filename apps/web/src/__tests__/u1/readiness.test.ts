// @vitest-environment node

// The public readiness of the site (ADR-0049): what an uptime monitor reads. The api answers /health/ready inside the
// network; the web passes on the names and verdicts only, and asks at most once every five seconds.
const healthy = { status: 'healthy', checks: [{ name: 'database', status: 'healthy' }] };
const unhealthy = { status: 'unhealthy', checks: [{ name: 'database', status: 'unhealthy' }] };
const noApi = { status: 'unhealthy', checks: [{ name: 'api', status: 'unhealthy' }] };

const apiAnswers = (body: unknown, status = 200) =>
  vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status }));

async function load() {
  vi.resetModules();
  return import('@/app/api/health/ready/route');
}

beforeEach(() => {
  vi.stubEnv('API_INTERNAL_URL', 'http://api:8080');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('GET /api/health/ready', () => {
  it('answers 200 with the names and verdicts of the api and nothing else', async () => {
    const fetchMock = apiAnswers({
      ...healthy,
      server: 'db-host',
      checks: [{ name: 'database', status: 'healthy', detail: 'host=10.0.0.1' }],
    });
    vi.stubGlobal('fetch', fetchMock);
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    const { GET } = await load();

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual(healthy);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api:8080/health/ready',
      expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }),
    );
    expect(timeout).toHaveBeenCalledWith(3000);
  });

  it('answers 503 with the failing check when the api says it is not ready', async () => {
    vi.stubGlobal('fetch', apiAnswers(unhealthy, 503));
    const { GET } = await load();

    const response = await GET();

    expect(response.status).toBe(503);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual(unhealthy);
  });

  it.each([
    [
      'cannot be reached or is too slow',
      vi.fn().mockRejectedValue(new DOMException('t', 'TimeoutError')),
    ],
    ['answers something else', vi.fn().mockImplementation(async () => new Response('<html>'))],
    ['answers an unknown shape', apiAnswers({ ok: true })],
    ['answers an error without checks', apiAnswers({ title: 'boom', detail: 'secret' }, 500)],
  ])('answers 503 naming the api when the api %s', async (_case, fetchMock) => {
    vi.stubGlobal('fetch', fetchMock);
    const { GET } = await load();

    const response = await GET();

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual(noApi);
  });

  it('never says 200 for an answer that is not 200, whatever its body claims', async () => {
    vi.stubGlobal('fetch', apiAnswers(healthy, 503));
    const { GET } = await load();

    expect((await GET()).status).toBe(503);
  });

  it('asks the api once for the calls of five seconds, also for calls at the same moment', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'Date'] });
    const fetchMock = apiAnswers(healthy);
    vi.stubGlobal('fetch', fetchMock);
    const { GET } = await load();

    await Promise.all([GET(), GET(), GET()]);
    vi.advanceTimersByTime(4000);
    // A clock of the server set back must not keep an old answer alive: the age is not read from it.
    vi.setSystemTime(new Date('2000-01-01T00:00:00Z'));
    expect((await GET()).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    await GET();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
