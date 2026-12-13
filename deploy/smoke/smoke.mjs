// Smoke test of the running stack, executed in a container inside the Compose network, so no
// port has to be published. Exits non zero when any check fails.
import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const limits = {
  healthSamples: 200,
  healthP95Ms: 100,
  readySamples: 20,
  readySpacingMs: 4000, // longer than the readiness cache, so each call is a real check
  readyP95Ms: 300,
  logSearchMs: 30_000,
};

export function p95(values) {
  if (values.length === 0) {
    throw new Error('p95 needs at least one value');
  }
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1];
}

function check(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

export async function runSmoke({
  apiUrl,
  webUrl,
  seqUrl,
  seqReadKey,
  adminAuthEnabled = false,
  adminOrigin,
  waitMs = 90_000,
  settings = limits,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  clock = () => performance.now(),
  log = console.log,
}) {
  const get = (url, headers) =>
    fetchImpl(url, { headers, signal: AbortSignal.timeout(10_000), redirect: 'manual' });

  const status = async (url) => {
    try {
      const response = await get(url);
      await response.arrayBuffer();
      return response.status;
    } catch {
      return 0;
    }
  };

  const deadline = clock() + waitMs;
  while (
    (await status(`${apiUrl}/health/ready`)) !== 200 ||
    (await status(`${webUrl}/api/health`)) !== 200
  ) {
    check(clock() < deadline, 'the stack did not become ready in time');
    await sleep(1000);
  }

  check((await status(`${apiUrl}/health`)) === 200, '/health did not answer 200');
  log('ok  /health 200');
  check((await status(`${apiUrl}/health/ready`)) === 200, '/health/ready did not answer 200');
  log('ok  /health/ready 200');

  const home = await get(`${webUrl}/`);
  const html = await home.text();
  check(home.status === 200, `home page answered ${home.status}`);
  check(
    /<h1[ >]/.test(html),
    'home page has no main heading (the page did not render its content)',
  );
  log('ok  home page 200 with its content');

  // u5-media: the public file of an image that does not exist is a 404 problem, never the single page app or a 5xx.
  const missing = await get(`${apiUrl}/api/public/media/${randomUUID()}.webp`);
  check(
    missing.status === 404,
    `the public file of an unknown image answered ${missing.status}, expected 404`,
  );
  check(
    (missing.headers.get('content-type') ?? '').startsWith('application/problem+json'),
    'the 404 of an unknown image is not problem+json',
  );
  await missing.arrayBuffer();
  log('ok  public file of an unknown image answers 404 problem+json');

  // u6-admin-content: every published project says in which languages it is published (BR2.4), so the site can show
  // "not available in this language" instead of a 404. An older api (rolled back) has no such list.
  const projects = await get(`${apiUrl}/api/public/projects`);
  check(
    projects.status === 200,
    `the public project list answered ${projects.status}, expected 200`,
  );
  const projectList = await projects.json().catch(() => null);
  check(Array.isArray(projectList), 'the public project list is not a JSON array');
  check(
    projectList.every(
      (item) =>
        Array.isArray(item.availableLanguages) &&
        item.availableLanguages.every((language) => language === 'en' || language === 'vi'),
    ),
    'a project of the public list has no valid availableLanguages',
  );
  log('ok  public project list carries availableLanguages');

  if (adminAuthEnabled) {
    // The bot check of the login (u4-admin-shell): a made up token must be refused with 403 turnstile_failed. The
    // body is valid, so the answer shows the check is wired in; the values are markers, not a real account.
    check(adminOrigin, 'ADMIN_ALLOWED_ORIGIN is needed to test the admin login');
    const login = await fetchImpl(`${apiUrl}/api/admin/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-portfolio-admin': '1',
        origin: adminOrigin,
      },
      body: JSON.stringify({
        email: 'smoke-probe@example.test',
        password: 'smoke-probe-not-a-password',
        turnstileToken: 'smoke-probe-token',
      }),
      signal: AbortSignal.timeout(10_000),
      redirect: 'manual',
    });
    const body = await login.json().catch(() => ({}));
    check(
      login.status === 403,
      `admin login with a made up token answered ${login.status}, expected 403`,
    );
    check(body.code === 'turnstile_failed', 'the 403 of the admin login is not turnstile_failed');
    log('ok  admin login refuses a made up Turnstile token (403 turnstile_failed)');
  }

  const probe = await get(`${apiUrl}/smoke-probe-${Date.now()}`);
  check(probe.status === 404, `probe path answered ${probe.status}, expected 404`);
  const { traceId } = await probe.json();
  check(/^[0-9a-f]{32}$/.test(traceId ?? ''), 'the 404 problem has no trace id');

  const query = new URL('/api/events', seqUrl);
  query.searchParams.set('filter', `traceId = '${traceId}'`);
  query.searchParams.set('count', '1');
  const searchDeadline = clock() + settings.logSearchMs;
  for (;;) {
    let found = false;
    try {
      const response = await get(query.href, seqReadKey ? { 'X-Seq-ApiKey': seqReadKey } : {});
      check(response.status !== 401 && response.status !== 403, 'unauthorized');
      found = response.ok && (await response.json()).length > 0;
    } catch (error) {
      check(error.message !== 'unauthorized', 'Seq refused the query: check SEQ_READ_API_KEY');
    }
    if (found) {
      break;
    }
    check(clock() < searchDeadline, `trace ${traceId} was not found in Seq within 30 seconds`);
    await sleep(2000);
  }
  log('ok  request found in Seq by its trace id');

  const measure = async (path, samples, spacingMs) => {
    const durations = [];
    for (let index = 0; index < samples; index += 1) {
      if (index > 0 && spacingMs > 0) {
        await sleep(spacingMs);
      }
      const started = clock();
      const code = await status(`${apiUrl}${path}`);
      durations.push(clock() - started);
      check(code === 200, `${path} answered ${code} while measuring`);
    }
    return p95(durations);
  };

  const health = await measure('/health', settings.healthSamples, 0);
  check(
    health <= settings.healthP95Ms,
    `/health p95 ${health.toFixed(1)} ms is over ${settings.healthP95Ms} ms`,
  );
  log(`ok  /health p95 ${health.toFixed(1)} ms (limit ${settings.healthP95Ms} ms)`);

  const ready = await measure('/health/ready', settings.readySamples, settings.readySpacingMs);
  check(
    ready <= settings.readyP95Ms,
    `/health/ready p95 ${ready.toFixed(1)} ms is over ${settings.readyP95Ms} ms`,
  );
  log(`ok  /health/ready p95 ${ready.toFixed(1)} ms (limit ${settings.readyP95Ms} ms)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runSmoke({
    apiUrl: process.env.API_URL ?? 'http://api:8080',
    webUrl: process.env.WEB_URL ?? 'http://web:3000',
    seqUrl: process.env.SEQ_URL ?? 'http://seq:80',
    seqReadKey: process.env.SEQ_READ_API_KEY,
    adminAuthEnabled: process.env.ADMIN_AUTH_ENABLED === 'true',
    adminOrigin: process.env.ADMIN_ALLOWED_ORIGIN,
  }).then(
    () => console.log('Smoke test passed'),
    (error) => {
      console.error(`Smoke test FAILED: ${error.message}`);
      process.exitCode = 1;
    },
  );
}
