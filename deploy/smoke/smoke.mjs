// Smoke test of the running stack, executed in a container inside the Compose network, so no
// port has to be published. Exits non zero when any check fails.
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
    html.includes('data-status="operational"'),
    'home page does not report the API as operational',
  );
  log('ok  home page 200, API operational');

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
  }).then(
    () => console.log('Smoke test passed'),
    (error) => {
      console.error(`Smoke test FAILED: ${error.message}`);
      process.exitCode = 1;
    },
  );
}
