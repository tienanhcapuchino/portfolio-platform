import assert from 'node:assert/strict';
import { test } from 'node:test';
import { limits, p95, runSmoke } from '../../../deploy/smoke/smoke.mjs';
import { startServer } from './fake-server.mjs';

const traceId = 'a'.repeat(32);

/** One server playing api, web and Seq. `faults` switches single answers to a failing one. */
async function fakeStack(faults = {}) {
  const queries = [];
  const logins = [];
  const server = await startServer(({ method, url, headers, body }) => {
    if (url.pathname === '/health') {
      return { status: faults.health ?? 200, body: { status: 'healthy' } };
    }
    if (url.pathname === '/health/ready') {
      return { status: faults.ready ?? 200, body: {} };
    }
    if (url.pathname === '/api/health') {
      return { body: {} };
    }
    if (url.pathname === '/') {
      return { body: faults.emptyHome ? '<p>error</p>' : '<h1>Tien Anh</h1>' };
    }
    if (url.pathname === '/api/admin/auth/login') {
      logins.push({ method, headers, body: JSON.parse(body) });
      return faults.loginAnswer ?? { status: 403, body: { code: 'turnstile_failed' } };
    }
    if (/^\/api\/public\/media\/[0-9a-f-]{36}\.webp$/.test(url.pathname)) {
      return (
        faults.mediaAnswer ?? {
          status: 404,
          headers: { 'content-type': 'application/problem+json' },
          body: { code: 'not_found' },
        }
      );
    }
    if (url.pathname === '/api/public/projects') {
      return (
        faults.projectsAnswer ?? {
          body: [
            { slug: 'a', availableLanguages: ['en', 'vi'] },
            { slug: 'b', availableLanguages: ['en'] },
          ],
        }
      );
    }
    if (url.pathname.startsWith('/smoke-probe-')) {
      return { status: 404, body: { traceId: faults.traceId ?? traceId } };
    }
    if (url.pathname === '/api/events') {
      queries.push({ filter: url.searchParams.get('filter'), key: headers['x-seq-apikey'] });
      if (faults.seqStatus) {
        return { status: faults.seqStatus, body: {} };
      }
      return { body: faults.logMissing ? [] : [{ Id: 'event-1' }] };
    }
    return { status: 500 };
  });
  return { ...server, queries, logins };
}

const quick = { ...limits, healthSamples: 5, readySamples: 2, readySpacingMs: 1, logSearchMs: 50 };

const run = (stack, options = {}) =>
  runSmoke({
    apiUrl: stack.url,
    webUrl: stack.url,
    seqUrl: stack.url,
    seqReadKey: 'read-key',
    waitMs: 200,
    settings: quick,
    sleep: () => new Promise((resolve) => setTimeout(resolve, 5)),
    log: () => {},
    ...options,
  });

async function withStack(faults, body) {
  const stack = await fakeStack(faults);
  try {
    await body(stack);
  } finally {
    await stack.close();
  }
}

test('the default limits are the agreed targets', () => {
  assert.deepEqual(limits, {
    healthSamples: 200,
    healthP95Ms: 100,
    readySamples: 20,
    readySpacingMs: 4000,
    readyP95Ms: 300,
    logSearchMs: 30000,
  });
});

test('p95 takes the nearest rank and refuses an empty list', () => {
  assert.equal(p95(Array.from({ length: 100 }, (_, index) => 100 - index)), 95);
  assert.equal(p95([7]), 7);
  assert.throws(() => p95([]));
});

test('a healthy stack passes and the log is searched by trace id with the read key', () =>
  withStack({}, async (stack) => {
    await run(stack);
    assert.deepEqual(stack.queries[0], { filter: `traceId = '${traceId}'`, key: 'read-key' });
  }));

for (const [name, faults, expected] of [
  ['a stack that never becomes ready', { ready: 503 }, /did not become ready/],
  ['a failing liveness endpoint', { health: 500 }, /\/health did not answer 200/],
  ['a home page without its content', { emptyHome: true }, /main heading/],
  ['a problem without a trace id', { traceId: 'nope' }, /no trace id/],
  ['a request that never reaches Seq', { logMissing: true }, /not found in Seq/],
  ['a refused log query', { seqStatus: 401 }, /SEQ_READ_API_KEY/],
  [
    'a project list without availableLanguages (an api that was rolled back)',
    { projectsAnswer: { body: [{ slug: 'a' }] } },
    /availableLanguages/,
  ],
  [
    'a project list with a language the site does not have',
    { projectsAnswer: { body: [{ slug: 'a', availableLanguages: ['fr'] }] } },
    /availableLanguages/,
  ],
  [
    'a failing project list',
    { projectsAnswer: { status: 500, body: {} } },
    /project list answered 500/,
  ],
]) {
  test(`fails on ${name}`, () =>
    withStack(faults, async (stack) => {
      await assert.rejects(run(stack), expected);
    }));
}

test('fails when a p95 limit is exceeded', () =>
  withStack({}, async (stack) => {
    let now = 0;
    await assert.rejects(
      run(stack, {
        clock: () => (now += 101),
        waitMs: 1_000_000,
        settings: { ...quick, logSearchMs: 1_000_000 },
      }),
      /\/health p95 101\.0 ms is over 100 ms/,
    );
  }));

// u4-admin-shell: the bot check of the login.
const adminOptions = { adminAuthEnabled: true, adminOrigin: 'https://admin.example.test' };

test('with the admin login on, a made up token must get 403 turnstile_failed, with the CSRF headers', () =>
  withStack({}, async (stack) => {
    await run(stack, adminOptions);

    assert.equal(stack.logins.length, 1);
    const [login] = stack.logins;
    assert.equal(login.method, 'POST');
    assert.equal(login.headers['x-portfolio-admin'], '1');
    assert.equal(login.headers.origin, 'https://admin.example.test');
    assert.equal(login.headers['content-type'], 'application/json');
    assert.equal(typeof login.body.turnstileToken, 'string');
    assert.ok(login.body.turnstileToken.length > 0);
  }));

test('with the admin login off, the login is not called at all', () =>
  withStack({}, async (stack) => {
    await run(stack, { adminAuthEnabled: false, adminOrigin: 'https://admin.example.test' });
    await run(stack);

    assert.equal(stack.logins.length, 0);
  }));

for (const [name, loginAnswer, expected] of [
  [
    'a login that lets the made up token through',
    { status: 401, body: { code: 'invalid_credentials' } },
    /answered 401, expected 403/,
  ],
  [
    'a 403 that is not turnstile_failed',
    { status: 403, body: { code: 'forbidden' } },
    /not turnstile_failed/,
  ],
]) {
  test(`fails on ${name}`, () =>
    withStack({ loginAnswer }, async (stack) => {
      await assert.rejects(run(stack, adminOptions), expected);
    }));
}

test('needs the allowed origin to test the admin login', () =>
  withStack({}, async (stack) => {
    await assert.rejects(run(stack, { adminAuthEnabled: true }), /ADMIN_ALLOWED_ORIGIN/);
  }));

test('fails when the public file of an unknown image is not a 404 problem (u5-media)', async () => {
  await withStack({ mediaAnswer: { status: 200, body: {} } }, async (stack) => {
    await assert.rejects(run(stack), /public file of an unknown image answered 200/);
  });
  await withStack(
    { mediaAnswer: { status: 404, headers: { 'content-type': 'text/html' }, body: '<p>x</p>' } },
    async (stack) => {
      await assert.rejects(run(stack), /not problem\+json/);
    },
  );
  await withStack({ mediaAnswer: { status: 500, body: {} } }, async (stack) => {
    await assert.rejects(run(stack), /answered 500/);
  });
});
