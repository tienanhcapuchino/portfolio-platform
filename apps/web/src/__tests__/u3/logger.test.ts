// @vitest-environment node
import { createLogger, logger, pickAllowed, resetLogger, traceIdOf } from '@/lib/logger';

afterEach(() => {
  vi.unstubAllEnvs();
  resetLogger();
});

describe('logger', () => {
  it('keeps only the fields of the allow list', () => {
    expect(
      pickAllowed({
        route: '/x',
        apiDurationMs: 5,
        outcome: 'ok',
        ip: '1.2.3.4',
        cookie: 'a=b',
        signature: 'abc',
        nested: { a: 1 },
        status: undefined,
      }),
    ).toEqual({ route: '/x', apiDurationMs: 5, outcome: 'ok' });
    expect(pickAllowed(undefined)).toEqual({});
  });

  it('writes one JSON line per entry and skips levels below the minimum', () => {
    const lines: string[] = [];
    const log = createLogger({
      write: (line) => lines.push(line),
      now: () => new Date('2026-01-01T00:00:00Z'),
    });

    log.log('debug', 'hidden');
    log.log('info', 'shown', { route: '/', secret: 'x' }, 'a'.repeat(32));

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toEqual({
      ts: '2026-01-01T00:00:00.000Z',
      level: 'info',
      service: 'web',
      msg: 'shown',
      traceId: 'a'.repeat(32),
      route: '/',
    });
  });

  it('sends warnings to Seq in the background and ignores its failure', async () => {
    const sent: { url: string; init: RequestInit }[] = [];
    const log = createLogger({
      write: () => undefined,
      seqUrl: 'http://seq:5341/',
      seqApiKey: 'key',
      fetchImpl: ((url: string, init: RequestInit) => {
        sent.push({ url, init });
        return Promise.reject(new Error('down'));
      }) as unknown as typeof fetch,
    });

    log.log('info', 'quiet');
    log.log('warn', 'loud', { route: '/' });
    await Promise.resolve();

    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe('http://seq:5341/api/events/raw?clef');
    expect((sent[0].init.headers as Record<string, string>)['X-Seq-ApiKey']).toBe('key');
    expect(JSON.parse(String(sent[0].init.body))['@l']).toBe('Warning');
  });

  it('reads the trace id of a well formed traceparent only', () => {
    expect(traceIdOf(`00-${'a'.repeat(32)}-${'b'.repeat(16)}-01`)).toBe('a'.repeat(32));
    expect(traceIdOf('garbage')).toBeUndefined();
    expect(traceIdOf(null)).toBeUndefined();
  });

  it('builds the process logger from the environment once', () => {
    vi.stubEnv('LOG_LEVEL', 'debug');
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);

    logger().log('debug', 'visible');

    expect(logger()).toBe(logger());
    expect(write).toHaveBeenCalledOnce();
    write.mockRestore();
  });
});
