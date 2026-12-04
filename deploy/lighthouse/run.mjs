// Runs Lighthouse against the page of the web container (shared network namespace) and fails when
// any category scores below the floor.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FLOOR = 0.95;
export const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

/** Returns one message per category that is missing or below the floor. */
export function findShortfalls(report, floor = FLOOR) {
  return categories.flatMap((name) => {
    const score = report.categories?.[name]?.score;
    return typeof score === 'number' && score >= floor
      ? []
      : [`${name}: ${typeof score === 'number' ? Math.round(score * 100) : 'no score'}`];
  });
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

function main() {
  const url = process.env.LIGHTHOUSE_URL ?? 'http://localhost:3000/';
  const output = '/tmp/lighthouse.json';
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

  const report = JSON.parse(readFileSync(output, 'utf8'));
  for (const name of categories) {
    console.log(`${name}: ${Math.round((report.categories[name]?.score ?? 0) * 100)}`);
  }
  const shortfalls = findShortfalls(report);
  if (shortfalls.length > 0) {
    for (const audit of Object.values(report.audits)) {
      if (typeof audit.score === 'number' && audit.score < 0.9) {
        console.log(`  audit ${audit.id}: ${audit.score} ${audit.displayValue ?? ''}`);
      }
    }
    throw new Error(`below ${FLOOR * 100}: ${shortfalls.join(', ')}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
    console.log('Lighthouse passed');
  } catch (error) {
    console.error(`Lighthouse FAILED: ${error.message}`);
    process.exitCode = 1;
  }
}
