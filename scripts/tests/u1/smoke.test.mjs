import assert from 'node:assert/strict';
import { test } from 'node:test';
import { limits, p95, runSmoke } from '../../../deploy/smoke/smoke.mjs';
import { startServer } from './fake-server.mjs';

const traceId = 'a'.repeat(32);

/** One server playing api, web and Seq. `faults` switches single answers to a failing one. */
async function fakeStack(faults = {}) {
  const queries = [];
  const server = await startServer(({ url, headers }) => {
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
      return { body: `<p data-status="${faults.webStatus ?? 'operational'}">API status</p>` };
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
  return { ...server, queries };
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
  ['a page that reports the API as down', { webStatus: 'unavailable' }, /operational/],
  ['a problem without a trace id', { traceId: 'nope' }, /no trace id/],
  ['a request that never reaches Seq', { logMissing: true }, /not found in Seq/],
  ['a refused log query', { seqStatus: 401 }, /SEQ_READ_API_KEY/],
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
