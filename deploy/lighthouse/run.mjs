// Runs Lighthouse against the page of the web container (shared network namespace) and fails when
// any category scores below the floor. The page is requested once to warm the server up, then
// measured three times; each category is judged on its median, so one noisy run decides nothing.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FLOOR = 0.95;
export const RUNS = 3;
export const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

const WARM_UP_TIMEOUT_MS = 30_000;

/** Returns one message per category that is missing or below the floor. */
export function findShortfalls(report, floor = FLOOR) {
  return categories.flatMap((name) => {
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
export function medianReport(reports) {
  return {
    categories: Object.fromEntries(
      categories.map((name) => {
        const scores = reports.map((report) => report.categories?.[name]?.score);
        const complete = scores.every((score) => typeof score === 'number');
        return [name, { score: complete ? median(scores) : null }];
      }),
    ),
  };
}

const summary = (report) =>
  categories
    .map((name) => {
      const score = report.categories?.[name]?.score;
      return `${name}=${typeof score === 'number' ? Math.round(score * 100) : 'no score'}`;
    })
    .join(' ');

/** Warms the page up once, measures it, and returns every report with the median of them. */
export async function measurePage({ warmUp, runOnce, runs = RUNS, log = console.log }) {
  await warmUp();
  const reports = [];
  for (let index = 1; index <= runs; index += 1) {
    const report = await runOnce(index);
    log(`run ${index} of ${runs}: ${summary(report)}`);
    reports.push(report);
  }
  const result = medianReport(reports);
  log(`median: ${summary(result)}`);
  return { reports, result };
}

async function requestPage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(WARM_UP_TIMEOUT_MS) });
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

function runLighthouse(url, output) {
  const run = spawnSync(
    'lighthouse',
    [
      url,
      '--output=json',
      `--output-path=${output}`,
      `--only-categories=${categories.join(',')}`,
      '--chrome-flags=--headless=new --no-sandbox',
      '--quiet',
    ],
    { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromePath() } },
  );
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

async function main() {
  const url = process.env.LIGHTHOUSE_URL ?? 'http://localhost:3000/';
  const { reports, result } = await measurePage({
    warmUp: () => requestPage(url),
    runOnce: (index) => runLighthouse(url, `/tmp/lighthouse-${index}.json`),
  });
  const shortfalls = findShortfalls(result);
  if (shortfalls.length > 0) {
    printWeakAudits(reports);
    throw new Error(`median below ${FLOOR * 100}: ${shortfalls.join(', ')}`);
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
