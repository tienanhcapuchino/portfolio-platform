import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { SEND_TIMEOUT_MS, sendContact } from '@/lib/contact/send';

const URL_PATTERN = '*/api/public/contact';
const payload = {
  name: 'An',
  email: 'an@example.test',
  body: 'Hello from a test.',
  turnstileToken: 'token',
  website: '',
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  server.resetHandlers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const answer = (response: () => Response) => server.use(http.post(URL_PATTERN, response));

const problem = (status: number, extra: object = {}, headers: Record<string, string> = {}) =>
  HttpResponse.json({ status, ...extra }, { status, headers });

describe('sending a message (contract C1)', () => {
  it('posts the fields as JSON and takes 202 as sent', async () => {
    let seen: unknown;
    server.use(
      http.post(URL_PATTERN, async ({ request }) => {
        seen = await request.json();
        return new HttpResponse(null, { status: 202 });
      }),
    );

    await expect(sendContact(payload)).resolves.toEqual({ kind: 'sent' });
    expect(seen).toEqual(payload);
  });

  it('gives the field errors of a 422', async () => {
    answer(() =>
      problem(422, {
        errors: [
          { field: 'email', code: 'invalid_format' },
          { field: 'body', code: 'too_short' },
          { field: 'body', code: 'too_long' },
          { field: 'name', code: 'new_code' },
        ],
      }),
    );

    await expect(sendContact(payload)).resolves.toEqual({
      kind: 'invalid',
      errors: { email: 'invalid_format', body: 'too_short', name: 'invalid_format' },
    });
  });

  it.each([
    ['only another field', () => problem(422, { errors: [{ field: 'turnstileToken' }] })],
    ['no list', () => problem(422)],
    ['a list of nothing', () => problem(422, { errors: [null] })],
    ['no JSON', () => new HttpResponse('<html>', { status: 422 })],
  ])('treats a 422 with %s as a failure', async (_name, response) => {
    answer(response);

    await expect(sendContact(payload)).resolves.toEqual({ kind: 'failed' });
  });

  it.each([
    ['3600', 60],
    ['61', 2],
    ['1', 1],
    ['0', null],
    ['soon', null],
    [null, null],
  ])('rounds Retry-After %j up to %s minutes', async (header, minutes) => {
    answer(() => problem(429, {}, header === null ? {} : { 'Retry-After': header }));

    await expect(sendContact(payload)).resolves.toEqual({ kind: 'rate-limited', minutes });
  });

  it.each([200, 201, 400, 403, 404, 413, 500, 503, 418])(
    'treats %i as a failure',
    async (status) => {
      answer(() => problem(status));

      await expect(sendContact(payload)).resolves.toEqual({ kind: 'failed' });
    },
  );

  it('treats a lost network as a failure and writes nothing to the console (NFR1.1)', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    answer(() => HttpResponse.error());

    await expect(sendContact(payload)).resolves.toEqual({ kind: 'failed' });
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('gives up after 20 seconds without an answer', async () => {
    vi.useFakeTimers();
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener('abort', () => reject(new DOMException('', 'AbortError')));
        }),
    );
    let result: unknown;
    void sendContact(payload).then((value) => {
      result = value;
    });

    await vi.advanceTimersByTimeAsync(SEND_TIMEOUT_MS - 1);
    expect(result).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toEqual({ kind: 'failed' });
  });
});
