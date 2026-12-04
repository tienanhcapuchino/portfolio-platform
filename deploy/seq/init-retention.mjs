// Sets the log retention of Seq to 7 days and reads it back. Safe to run again. Exits non zero
// when the stored policies are not exactly that.
import { pathToFileURL } from 'node:url';

export const RETENTION = '7.00:00:00';

const POLICIES = '/api/retentionpolicies';

async function expectOk(response, action) {
  if (!response.ok) {
    throw new Error(`${action} failed with status ${response.status}`);
  }
  return response;
}

/** Returns the headers needed to manage Seq: none when authentication is off. */
async function authorize({ url, password, fetchImpl }) {
  const anonymous = await fetchImpl(url + POLICIES);
  if (anonymous.ok) {
    return {};
  }
  if (anonymous.status !== 401) {
    throw new Error(`Reading the retention policies failed with status ${anonymous.status}`);
  }
  if (!password) {
    throw new Error('Seq requires authentication: set SEQ_ADMIN_PASSWORD');
  }

  const login = await fetchImpl(`${url}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ Username: 'admin', Password: password }),
  });
  if (!login.ok) {
    const body = await login.json().catch(() => ({}));
    if (body.MustChangePassword) {
      throw new Error(
        'Seq requires the first password change: sign in once in the Seq UI, change the password and put the new one in SEQ_ADMIN_PASSWORD',
      );
    }
    throw new Error(`Signing in to Seq failed with status ${login.status}`);
  }

  const cookie = (login.headers.get('set-cookie') ?? '').split(';')[0];
  const user = await login.json();
  return { Cookie: cookie, 'X-Seq-CsrfToken': user.CsrfToken ?? '' };
}

const wanted = (policy) => policy.RetentionTime === RETENTION && !policy.RemovedSignalExpression;

/** Policies that remove every event (no signal): these decide how long logs are kept. */
const coversAllEvents = (policy) => !policy.RemovedSignalExpression;

export async function initRetention({ url, password, fetchImpl = fetch, log = console.log }) {
  const headers = await authorize({ url, password, fetchImpl });
  const read = async () =>
    (await expectOk(await fetchImpl(url + POLICIES, { headers }), 'Reading policies')).json();

  const existing = (await read()).filter(coversAllEvents);
  const keep = existing.find(wanted);
  if (!keep) {
    await expectOk(
      await fetchImpl(url + POLICIES, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ RetentionTime: RETENTION, RemovedSignalExpression: null }),
      }),
      'Creating the retention policy',
    );
  }
  for (const policy of existing.filter((candidate) => candidate !== keep)) {
    await expectOk(
      await fetchImpl(`${url}${POLICIES}/${encodeURIComponent(policy.Id)}`, {
        method: 'DELETE',
        headers,
      }),
      'Removing another retention policy',
    );
  }

  const stored = (await read()).filter(coversAllEvents);
  if (stored.length !== 1 || !wanted(stored[0])) {
    throw new Error(
      `Retention read back as [${stored.map((policy) => policy.RetentionTime).join(', ')}], expected ${RETENTION}`,
    );
  }
  log(`Seq retention is ${RETENTION}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  initRetention({
    url: process.env.SEQ_URL ?? 'http://seq:80',
    password: process.env.SEQ_ADMIN_PASSWORD,
  }).catch((error) => {
    console.error(`seq-init failed: ${error.message}`);
    process.exitCode = 1;
  });
}
