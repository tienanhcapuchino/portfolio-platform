// Runs Lighthouse against the page of the web container (shared network namespace) and fails when
// any category scores below the floor. The page is requested once to warm the server up, then
// measured five times; each category is judged on its median, so one noisy run decides nothing.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

export const FLOOR = 0.95;
export const RUNS = 5;
export const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

// The five themes of the site and the two colour modes (U11, NFR21.2): every pair must reach the floor.
export const THEMES = ['workshop', 'safety', 'blueprint', 'verdigris', 'arc'];
export const MODES = ['light', 'dark'];
export const DEFAULT_CELL = { theme: 'workshop', mode: 'light' };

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

// Asynchronous on purpose: the page is served by the theme proxy of this very process, so a blocking
// spawnSync would freeze the proxy and Chrome would wait for a page that can never be answered.
function runLighthouse(url, output, mode = 'light') {
  // `preferredColorScheme=1` makes the browser report prefers-color-scheme: dark, which the dark palettes follow.
  const scheme = mode === 'dark' ? ' --blink-settings=preferredColorScheme=1' : '';
  return new Promise((resolve, reject) => {
    const child = spawn(
      'lighthouse',
      [
        url,
        '--output=json',
        `--output-path=${output}`,
        `--only-categories=${categories.join(',')}`,
        `--chrome-flags=--headless=new --no-sandbox${scheme}`,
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

/** The themes and modes to measure: LIGHTHOUSE_THEMES and LIGHTHOUSE_MODES (comma separated), every one by default. */
export function matrixFromEnv(env) {
  const pick = (value, known, name) => {
    const names = (value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const unknown = names.filter((item) => !known.includes(item));
    if (unknown.length > 0) {
      throw new Error(`${name} has an unknown value: ${unknown.join(', ')}`);
    }
    return names.length > 0 ? names : known;
  };
  const themes = pick(env.LIGHTHOUSE_THEMES, THEMES, 'LIGHTHOUSE_THEMES');
  const modes = pick(env.LIGHTHOUSE_MODES, MODES, 'LIGHTHOUSE_MODES');
  return themes.flatMap((theme) => modes.map((mode) => ({ theme, mode })));
}

/**
 * The pages to measure in a cell of the matrix: every page in the default look, and the home page, which draws the
 * header, the footer and the cards, in the other nine. The pages share their components, so the colours are judged once.
 */
export function pagesOfCell(cell, urls) {
  const isDefault = cell.theme === DEFAULT_CELL.theme && cell.mode === DEFAULT_CELL.mode;
  return isDefault ? urls : urls.slice(0, 1);
}

/** Puts the theme in the root element of a page: the only thing the saved settings change in the markup. */
export function withTheme(html, theme) {
  return html.replace(/(<html\b[^>]*?\sdata-theme=")[^"]*(")/i, `$1${theme}$2`);
}

// What the web compresses itself; pictures and fonts are compressed files already.
const COMPRESSIBLE = /^(text\/|application\/(javascript|json|manifest\+json|xml)|image\/svg\+xml)/i;

/**
 * A small server in front of the web container that answers the same pages with the theme put in `<html>`. The e2e
 * stack has no signed-in admin, so the theme is set here rather than saved through the admin API; the CSS of the
 * theme and the rest of the page are exactly what the web serves, compressed with gzip as the web does it (the page is
 * asked for plain only to put the theme in): without that the browser would load several times the bytes of the real site.
 */
export function startThemeProxy(target, theme) {
  const server = createServer((request, response) => {
    // Only paths of the measured site: a full address or `//host` would send the request somewhere else.
    const path = request.url ?? '/';
    // `canParse`: a target such as `/\\` would make `new URL` throw, outside the `.catch` below.
    const ours = path.startsWith('/') && !path.startsWith('//') && URL.canParse(path, target);
    const address = ours ? new URL(path, target) : null;
    if (address?.origin !== new URL(target).origin) {
      response.writeHead(400);
      response.end();
      return;
    }
    fetch(address, {
      headers: { 'accept-encoding': 'identity', accept: request.headers.accept ?? '*/*' },
      signal: AbortSignal.timeout(WARM_UP_TIMEOUT_MS),
    })
      .then(async (upstream) => {
        const type = upstream.headers.get('content-type') ?? '';
        const headers = Object.fromEntries(
          [...upstream.headers].filter(
            ([name]) => !['content-length', 'content-encoding', 'transfer-encoding'].includes(name),
          ),
        );
        const body = Buffer.from(await upstream.arrayBuffer());
        const content = /text\/html/i.test(type)
          ? Buffer.from(withTheme(body.toString('utf8'), theme))
          : body;
        const packed =
          COMPRESSIBLE.test(type) && /\bgzip\b/.test(request.headers['accept-encoding'] ?? '');
        if (packed) {
          headers['content-encoding'] = 'gzip';
        }
        response.writeHead(upstream.status, headers);
        response.end(packed ? gzipSync(content) : content);
      })
      .catch(() => {
        response.writeHead(502);
        response.end();
      });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        origin: `http://127.0.0.1:${port}`,
        close: () => new Promise((done) => server.close(done)),
      });
    });
  });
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
  const head = ['Page', ...categories, ...Object.keys(METRICS)];
  const lines = [
    `# lighthouse: ${state}`,
    '',
    `${failed.length} of ${pages.length} pages below ${FLOOR * 100}, medians of ${RUNS} runs, ${new Date().toISOString()}.`,
    ...(error ? ['', `Stopped by: ${error}`] : []),
    '',
    row(head),
    row(head.map(() => '---')),
    ...pages.map((page) =>
      row([
        page.label,
        ...categories.map((name) => scoreOf(page, name)),
        ...Object.values(METRICS).map((id) => metricOf(page.reports, id)),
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
    await measureAll(pages, () => writeSummary(folder, pages, { finished: false }));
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

/** Measures every page of the matrix into `pages`; `onPage` runs after each one. */
async function measureAll(pages, onPage) {
  const urls = urlsFromEnv(process.env);
  for (const cell of matrixFromEnv(process.env)) {
    const proxy = await startThemeProxy(new URL(urls[0]).origin, cell.theme);
    try {
      for (const [page, original] of pagesOfCell(cell, urls).entries()) {
        const source = new URL(original);
        const url = `${proxy.origin}${source.pathname}${source.search}`;
        const label = `${original} [${cell.theme}, ${cell.mode}]`;
        console.log(`page: ${label}`);
        const { reports, result } = await measurePage({
          warmUp: () => requestPage(url),
          runOnce: (index) => {
            const output = `/tmp/lighthouse-${cell.theme}-${cell.mode}-${page}-${index}.json`;
            return runLighthouse(url, output, cell.mode);
          },
        });
        if (findShortfalls(result).length > 0) {
          printWeakAudits(reports);
        }
        pages.push({ label, reports, result });
        onPage();
      }
    } finally {
      await proxy.close();
    }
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
