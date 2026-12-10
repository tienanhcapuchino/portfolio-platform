// Runs Lighthouse against pages of the web and admin containers (reached by name over the Compose
// network) and fails when a category that counts for the page scores below the floor. The page is
// requested once to warm the server up, then measured five times; each category is judged on its
// median, so one noisy run decides nothing.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FLOOR = 0.95;
export const RUNS = 5;
export const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

const WARM_UP_TIMEOUT_MS = 30_000;

/** The sign-in page of the admin: the Cloudflare widget cannot be measured, so it is blocked. */
export const ADMIN_BLOCKED_URL_PATTERNS = ['*challenges.cloudflare.com*'];

/**
 * What to measure and what counts for one page. The pages of the public site measure and enforce all four
 * categories at 95 (never lowered). The sign-in page of the admin is measured in all four, but only
 * accessibility blocks (NFR3.25): the admin is one private page that search engines never see.
 */
export function configFor(url) {
  const { pathname, host } = new URL(url);
  const adminSignIn = host.startsWith('admin') && pathname === '/login';
  return adminSignIn
    ? {
        measured: categories,
        enforced: ['accessibility'],
        blockedUrlPatterns: ADMIN_BLOCKED_URL_PATTERNS,
      }
    : { measured: categories, enforced: categories, blockedUrlPatterns: [] };
}

/** Returns one message per enforced category that is missing or below the floor. */
export function findShortfalls(report, floor = FLOOR, enforced = categories) {
  return enforced.flatMap((name) => {
    const score = report.categories?.[name]?.score;
    return typeof score === 'number' && score >= floor
      ? []
      : [`${name}: ${typeof score === 'number' ? Math.round(score * 100) : 'no score'}`];
  });
}

export function median(values) {
  if (values.length === 0) {
    throw new Error('a median needs at least one value');
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The median score of every category. A category that any run could not score has no score. */
export function medianReport(reports, measured = categories) {
  return {
    categories: Object.fromEntries(
      measured.map((name) => {
        const scores = reports.map((report) => report.categories?.[name]?.score);
        const complete = scores.every((score) => typeof score === 'number');
        return [name, { score: complete ? median(scores) : null }];
      }),
    ),
  };
}

export const summary = (report, measured = categories) =>
  measured
    .map((name) => {
      const score = report.categories?.[name]?.score;
      return `${name}=${typeof score === 'number' ? Math.round(score * 100) : 'no score'}`;
    })
    .join(' ');

/** Warms the page up once, measures it, and returns every report with the median of them. */
export async function measurePage({
  warmUp,
  runOnce,
  runs = RUNS,
  log = console.log,
  measured = categories,
}) {
  await warmUp();
  const reports = [];
  for (let index = 1; index <= runs; index += 1) {
    const report = await runOnce(index);
    log(`run ${index} of ${runs}: ${summary(report, measured)}`);
    reports.push(report);
  }
  const result = medianReport(reports, measured);
  log(`median: ${summary(result, measured)}`);
  return { reports, result };
}

async function requestPage(url) {
  // A new connection every time: the runs of the previous page block this process for a long
  // while, long enough for the server to close a connection kept alive from the earlier warm up.
  const response = await fetch(url, {
    headers: { connection: 'close' },
    signal: AbortSignal.timeout(WARM_UP_TIMEOUT_MS),
  });
  await response.arrayBuffer();
  if (!response.ok) {
    throw new Error(`warming up ${url} answered ${response.status}`);
  }
}

function chromePath() {
  const root = '/ms-playwright';
  const directory = readdirSync(root).find((name) => /^chromium-\d+$/.test(name));
  if (!directory) {
    throw new Error(`No Chromium below ${root}`);
  }
  const platform = readdirSync(`${root}/${directory}`).find((name) => name.startsWith('chrome-'));
  return `${root}/${directory}/${platform}/chrome`;
}

/** The arguments of one Lighthouse run for a page, from its configuration. */
export function lighthouseArguments(url, output, config = configFor(url)) {
  return [
    url,
    '--output=json',
    `--output-path=${output}`,
    `--only-categories=${config.measured.join(',')}`,
    ...config.blockedUrlPatterns.map((pattern) => `--blocked-url-patterns=${pattern}`),
    '--chrome-flags=--headless=new --no-sandbox',
    '--quiet',
  ];
}

function runLighthouse(url, output) {
  const run = spawnSync('lighthouse', lighthouseArguments(url, output), {
    stdio: 'inherit',
    env: { ...process.env, CHROME_PATH: chromePath() },
  });
  if (run.status !== 0) {
    throw new Error(`lighthouse exited with ${run.status}`);
  }
  return JSON.parse(readFileSync(output, 'utf8'));
}

function printWeakAudits(reports) {
  reports.forEach((report, index) => {
    for (const audit of Object.values(report.audits)) {
      if (typeof audit.score === 'number' && audit.score < 0.9) {
        console.log(
          `  run ${index + 1} audit ${audit.id}: ${audit.score} ${audit.displayValue ?? ''}`,
        );
      }
    }
  });
}

/** The pages to measure: LIGHTHOUSE_URLS (comma separated) or the single LIGHTHOUSE_URL. */
export function urlsFromEnv(env) {
  const list = (env.LIGHTHOUSE_URLS ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
  return list.length > 0 ? list : [env.LIGHTHOUSE_URL ?? 'http://localhost:3000/'];
}

async function main() {
  const failures = [];
  for (const [page, url] of urlsFromEnv(process.env).entries()) {
    console.log(`page: ${url}`);
    const config = configFor(url);
    const { reports, result } = await measurePage({
      warmUp: () => requestPage(url),
      runOnce: (index) => runLighthouse(url, `/tmp/lighthouse-${page}-${index}.json`),
      measured: config.measured,
    });
    const shortfalls = findShortfalls(result, FLOOR, config.enforced);
    if (shortfalls.length > 0) {
      printWeakAudits(reports);
      failures.push(`${url} median below ${FLOOR * 100}: ${shortfalls.join(', ')}`);
    }
  }
  if (failures.length > 0) {
    throw new Error(failures.join('; '));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main();
    console.log('Lighthouse passed');
  } catch (error) {
    console.error(`Lighthouse FAILED: ${error.message}`);
    process.exitCode = 1;
  }
}
