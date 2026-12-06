// Load generator of the web measurement (scripts/measure-web.ps1). It runs in a container of the
// Compose network and calls the web, which reads the api. It sends a fixed rate of page requests,
// spread over the pages of the public site in both languages, first a warm up that is not
// measured and then the measured window. It prints one JSON document with what it saw.
export function percentile(values, fraction) {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)];
}

const pad = (n) => String(n).padStart(3, '0');

export function pagesFor(projects) {
  return [
    () => '/',
    () => '/vi',
    () => '/projects',
    () => '/vi/projects',
    (n) => `/projects/sample-scale-project-${pad((n % projects) + 1)}`,
    (n) => `/vi/projects/sample-scale-project-${pad((n % projects) + 1)}`,
    () => '/cv',
    () => '/vi/privacy',
  ];
}

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

function positive(name) {
  const value = Number(required(name));
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number`);
  }
  return value;
}

async function main() {
  const settings = {
    target: required('TARGET_URL'),
    rate: positive('RATE_PER_SECOND'),
    warmup: positive('WARMUP_SECONDS'),
    duration: positive('DURATION_SECONDS'),
    projects: positive('PROJECT_COUNT'),
  };
  const pages = pagesFor(settings.projects);
  const warmupRequests = settings.warmup * settings.rate;
  const totalRequests = (settings.warmup + settings.duration) * settings.rate;
  const samples = [];
  const pending = [];
  const started = performance.now();

  for (let n = 0; n < totalRequests; n += 1) {
    const due = started + (n * 1000) / settings.rate;
    const wait = due - performance.now();
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    const measured = n >= warmupRequests;
    const path = pages[n % pages.length](n);
    pending.push(
      (async () => {
        const begin = performance.now();
        let status = 0;
        try {
          const response = await fetch(settings.target + path, {
            headers: { accept: 'text/html' },
          });
          await response.arrayBuffer();
          status = response.status;
        } catch {
          status = 0;
        }
        if (measured) {
          samples.push({ path, status, ms: performance.now() - begin });
        }
      })(),
    );
  }
  await Promise.all(pending);

  const statuses = {};
  for (const sample of samples) {
    statuses[sample.status] = (statuses[sample.status] ?? 0) + 1;
  }
  console.log(
    JSON.stringify({
      requests: samples.length,
      statuses,
      p50Ms: Math.round(
        percentile(
          samples.map((s) => s.ms),
          0.5,
        ),
      ),
      p95Ms: Math.round(
        percentile(
          samples.map((s) => s.ms),
          0.95,
        ),
      ),
      maxMs: Math.round(Math.max(0, ...samples.map((s) => s.ms))),
    }),
  );
}

import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
