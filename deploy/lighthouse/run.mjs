// Runs Lighthouse against the pages of the web container (shared network namespace) and fails when
// any category scores below the floor. Every page is measured once without counting it, to warm the
// server, its images and the caches up, then five times; each category is judged on its median, so one
// noisy run decides nothing. One look only: the default theme in light mode (ADR-0047).
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FLOOR = 0.95;
export const RUNS = 5;
export const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

/** The runs of one machine are comparable only while its benchmark index stays within this spread. */
export const BENCHMARK_SPREAD = 0.25;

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

/**
 * Measures the page once without counting it, then `runs` times, and returns every counted report with
 * the median of them. The first run is a full one, so images, fonts and scripts are warm as well.
 */
export async function measurePage({ runOnce, runs = RUNS, log = console.log }) {
  log(`warm up (not counted): ${summary(await runOnce(0))}`);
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
  return new Promise((resolve, reject) => {
    const child = spawn(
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
    child.on('error', reject);
    child.on('close', (status) => {
      if (status !== 0) {
        reject(new Error(`lighthouse exited with ${status}`));
        return;
      }
      resolve(JSON.parse(readFileSync(output, 'utf8')));
    });
  });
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

/** The counted runs of a page: LIGHTHOUSE_RUNS (the quick run of a developer), five by default. */
export function runsFromEnv(env) {
  const value = (env.LIGHTHOUSE_RUNS ?? '').trim();
  if (value === '') {
    return RUNS;
  }
  const runs = Number(value);
  if (!Number.isInteger(runs) || runs < 1) {
    throw new Error(`LIGHTHOUSE_RUNS must be a positive whole number, not ${value}`);
  }
  return runs;
}

/** The timings behind the performance score, shown for every page. */
const METRICS = {
  'FCP ms': 'first-contentful-paint',
  'LCP ms': 'largest-contentful-paint',
  'TBT ms': 'total-blocking-time',
  'SI ms': 'speed-index',
  CLS: 'cumulative-layout-shift',
};

const ITEMS_SHOWN = 5;

/** The things an audit points at: files, elements or messages. Insights keep them in lists inside the list. */
function auditItems(audit) {
  const flat = (audit.details?.items ?? []).flatMap((item) => item?.items ?? [item]);
  return flat
    .map((item) => {
      const name = item?.url ?? item?.node?.selector ?? item?.description ?? item?.source?.url;
      const size = item?.wastedBytes ?? item?.totalBytes;
      if (typeof name !== 'string') {
        return '';
      }
      return typeof size === 'number' ? `${name} (${Math.round(size / 1024)} KiB)` : name;
    })
    .filter(Boolean);
}

/** The audits below 0.9 over all the runs of a page, each one once, the ones weak in most runs first. */
export function weakAudits(reports) {
  const found = new Map();
  for (const report of reports) {
    for (const audit of Object.values(report.audits ?? {})) {
      if (typeof audit.score === 'number' && audit.score < 0.9) {
        found.set(audit.id, [...(found.get(audit.id) ?? []), audit]);
      }
    }
  }
  return [...found]
    .map(([id, audits]) => ({
      id,
      runs: audits.length,
      score: median(audits.map((audit) => audit.score)),
      value: audits[0].displayValue ?? '',
      items: [...new Set(audits.flatMap(auditItems))].slice(0, ITEMS_SHOWN),
    }))
    .sort((a, b) => b.runs - a.runs || a.score - b.score);
}

function metricOf(reports, id) {
  const values = reports
    .map((report) => report.audits?.[id]?.numericValue)
    .filter((value) => typeof value === 'number');
  if (values.length === 0) {
    return '-';
  }
  return id === METRICS.CLS ? median(values).toFixed(3) : String(Math.round(median(values)));
}

const benchmarkOf = (report) => report.environment?.benchmarkIndex;

const numbersOf = (values) => values.filter((value) => typeof value === 'number');

const spreadText = (values) =>
  values.length === 0
    ? '-'
    : `${Math.round(median(values))} (${Math.round(Math.min(...values))}–${Math.round(Math.max(...values))})`;

/** A warning when the machine itself was not steady over all the counted runs, or an empty string. */
export function unsteadyMachine(pages) {
  const values = numbersOf(pages.flatMap((page) => page.reports.map(benchmarkOf)));
  const min = Math.min(...values);
  const max = Math.max(...values);
  return values.length > 1 && max - min > min * BENCHMARK_SPREAD
    ? `WARNING: the measuring machine was not steady (benchmarkIndex ${Math.round(min)}–${Math.round(max)}, ` +
        `more than ${BENCHMARK_SPREAD * 100} % apart): a low performance score may be the machine, not the page.`
    : '';
}

/** The values of every counted run, in order. */
function eachRun(reports, value) {
  return reports
    .map((report) => {
      const found = value(report);
      return typeof found === 'number' ? String(Math.round(found)) : '-';
    })
    .join(', ');
}

/** The summary of the pages measured so far: the scores of all, and what pulls the failed ones down. */
export function summaryMarkdown(pages, { finished = false, error = '' } = {}) {
  const failed = pages.filter((page) => findShortfalls(page.result).length > 0);
  const complete = finished && pages.length > 0;
  const state = !complete ? 'NOT FINISHED' : failed.length > 0 ? 'FAILED' : 'passed';
  const scoreOf = (page, name) => {
    const { score } = page.result.categories[name];
    const text = typeof score === 'number' ? String(Math.round(score * 100)) : 'no score';
    return typeof score === 'number' && score >= FLOOR ? text : `**${text}**`;
  };
  const row = (cells) => `| ${cells.join(' | ')} |`;
  const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)];
  const runs = pages[0]?.reports.length ?? RUNS;
  const warning = unsteadyMachine(pages);
  const lines = [
    `# lighthouse: ${state}`,
    '',
    ...(warning ? [warning, ''] : []),
    `${failed.length} of ${pages.length} pages below ${FLOOR * 100}, medians of ${runs} runs, ${new Date().toISOString()}.`,
    ...(runs < RUNS ? ['Quick run: for reference only, the floor is judged on five runs.'] : []),
    ...(error ? ['', `Stopped by: ${error}`] : []),
    '',
    ...table(
      ['Page', ...categories, ...Object.keys(METRICS), 'benchmarkIndex (min–max)'],
      pages.map((page) => [
        page.label,
        ...categories.map((name) => scoreOf(page, name)),
        ...Object.values(METRICS).map((id) => metricOf(page.reports, id)),
        spreadText(numbersOf(page.reports.map(benchmarkOf))),
      ]),
    ),
    '',
    '## Every run',
    '',
    ...table(
      ['Page', 'performance', 'LCP ms', 'TBT ms'],
      pages.map((page) => [
        page.label,
        eachRun(page.reports, (report) => {
          const score = report.categories?.performance?.score;
          return typeof score === 'number' ? score * 100 : null;
        }),
        eachRun(page.reports, (report) => report.audits?.[METRICS['LCP ms']]?.numericValue),
        eachRun(page.reports, (report) => report.audits?.[METRICS['TBT ms']]?.numericValue),
      ]),
    ),
  ];
  for (const page of failed) {
    lines.push('', `## ${page.label}`, '', `Below: ${findShortfalls(page.result).join(', ')}`, '');
    for (const audit of weakAudits(page.reports)) {
      const seen = `score ${audit.score}, ${audit.runs} of ${page.reports.length} runs`;
      lines.push(`- ${audit.id} (${seen}) ${audit.value}`.trimEnd());
      lines.push(...audit.items.map((item) => `  - ${item}`));
    }
  }
  return `${lines.join('\n')}\n`;
}

/** Writes summary.md into the folder. The scores decide the run, so a folder that cannot be written only warns. */
export function writeSummary(folder, pages, state, log = console.log) {
  if (!folder) {
    return;
  }
  try {
    writeFileSync(join(folder, 'summary.md'), summaryMarkdown(pages, state));
  } catch (error) {
    log(`the summary could not be written: ${error.message}`);
  }
}

async function main() {
  const folder = process.env.LIGHTHOUSE_SUMMARY_DIR;
  const pages = [];
  try {
    await measureAll({ pages, onPage: () => writeSummary(folder, pages, { finished: false }) });
  } catch (error) {
    writeSummary(folder, pages, { finished: false, error: error.message });
    throw error;
  }
  writeSummary(folder, pages, { finished: true });
  const failures = pages.flatMap((page) => {
    const shortfalls = findShortfalls(page.result);
    return shortfalls.length > 0
      ? [`${page.label} median below ${FLOOR * 100}: ${shortfalls.join(', ')}`]
      : [];
  });
  if (failures.length > 0) {
    throw new Error(failures.join('; '));
  }
}

/** Measures every page of LIGHTHOUSE_URLS, straight from the web, into `pages`; `onPage` runs after each one. */
export async function measureAll({
  env = process.env,
  pages,
  onPage = () => {},
  runOnce = runLighthouse,
  log = console.log,
}) {
  const runs = runsFromEnv(env);
  for (const [page, url] of urlsFromEnv(env).entries()) {
    log(`page: ${url}`);
    const { reports, result } = await measurePage({
      runOnce: (index) => runOnce(url, `/tmp/lighthouse-${page}-${index}.json`),
      runs,
      log,
    });
    if (findShortfalls(result).length > 0) {
      printWeakAudits(reports);
    }
    pages.push({ label: url, reports, result });
    onPage();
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
