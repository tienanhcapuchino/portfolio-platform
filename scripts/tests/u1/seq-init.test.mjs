import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initRetention, RETENTION } from '../../../deploy/seq/init-retention.mjs';
import { startServer } from './fake-server.mjs';

/** Behaves like the parts of the Seq 2025.2 HTTP API that the script uses. */
async function fakeSeq({ password, policies = [], ignoreWrites = false, mustChange = false }) {
  const stored = [...policies];
  let next = 1;
  const server = await startServer(({ method, url, headers, body }) => {
    if (url.pathname === '/api/users/login') {
      if (mustChange) {
        return { status: 401, body: { MustChangePassword: true } };
      }
      return JSON.parse(body).Password === password
        ? { headers: { 'Set-Cookie': 'Seq-Session=s1; path=/' }, body: { CsrfToken: 'c1' } }
        : { status: 400, body: {} };
    }
    if (password && headers.cookie !== 'Seq-Session=s1') {
      return { status: 401, body: { Error: 'Please log in.' } };
    }
    if (url.pathname === '/api/retentionpolicies' && method === 'GET') {
      return { body: stored };
    }
    if (url.pathname === '/api/retentionpolicies' && method === 'POST') {
      if (!ignoreWrites) {
        stored.push({ ...JSON.parse(body), Id: `new-${next++}` });
      }
      return { status: 201, body: {} };
    }
    if (method === 'DELETE') {
      const id = url.pathname.split('/').at(-1);
      if (!ignoreWrites) {
        stored.splice(
          stored.findIndex((policy) => policy.Id === id),
          1,
        );
      }
      return { body: {} };
    }
    return { status: 404 };
  });
  return { ...server, stored };
}

const policy = (Id, RetentionTime, RemovedSignalExpression = null) => ({
  Id,
  RetentionTime,
  RemovedSignalExpression,
});

async function withSeq(options, body) {
  const seq = await fakeSeq(options);
  try {
    await body(seq);
  } finally {
    await seq.close();
  }
}

const run = (seq, password) => initRetention({ url: seq.url, password, log: () => {} });

test('creates the 7 day policy on an empty server', () =>
  withSeq({}, async (seq) => {
    await run(seq);
    assert.deepEqual(
      seq.stored.map((entry) => entry.RetentionTime),
      [RETENTION],
    );
    assert.equal(RETENTION, '7.00:00:00');
  }));

test('is idempotent', () =>
  withSeq({ policies: [policy('a', RETENTION)] }, async (seq) => {
    await run(seq);
    await run(seq);
    assert.deepEqual(seq.stored, [policy('a', RETENTION)]);
  }));

test('replaces other policies for all events and keeps signal specific ones', () =>
  withSeq(
    { policies: [policy('a', '30.00:00:00'), policy('b', '1.00:00:00', { SignalId: 's' })] },
    async (seq) => {
      await run(seq);
      assert.deepEqual(seq.stored.map((entry) => entry.Id).sort(), ['b', 'new-1']);
    },
  ));

test('signs in when authentication is on', () =>
  withSeq({ password: 'secret-for-test' }, async (seq) => {
    await run(seq, 'secret-for-test');
    assert.equal(seq.stored.length, 1);
  }));

for (const [name, options, password, expected] of [
  ['no password is configured', { password: 'x' }, undefined, /set SEQ_ADMIN_PASSWORD/],
  ['the password is wrong', { password: 'x' }, 'y', /status 400/],
  ['Seq demands a password change', { password: 'x', mustChange: true }, 'x', /password change/],
  ['the value read back differs', { ignoreWrites: true }, undefined, /read back/],
]) {
  test(`fails when ${name}`, () =>
    withSeq(options, async (seq) => {
      await assert.rejects(run(seq, password), expected);
    }));
}
