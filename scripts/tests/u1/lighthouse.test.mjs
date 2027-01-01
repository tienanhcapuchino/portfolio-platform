import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  categories,
  findShortfalls,
  FLOOR,
  measureAll,
  measurePage,
  median,
  medianReport,
  RUNS,
  runsFromEnv,
  summaryMarkdown,
  unsteadyMachine,
  urlsFromEnv,
  weakAudits,
  writeSummary,
} from '../../../deploy/lighthouse/run.mjs';

const report = (scores) => ({
  categories: Object.fromEntries(
    categories.map((name) => [name, { score: name in scores ? scores[name] : 1 }]),
  ),
});

test('the floor is 95 for four categories including accessibility', () => {
  assert.equal(FLOOR, 0.95);
  assert.deepEqual(categories, ['performance', 'accessibility', 'best-practices', 'seo']);
});

test('accepts scores at the floor', () => {
  assert.deepEqual(findShortfalls(report({ accessibility: 0.95 })), []);
});

test('names every category below the floor or without a score', () => {
  assert.deepEqual(findShortfalls(report({ accessibility: 0.94, seo: null })), [
    'accessibility: 94',
    'seo: no score',
  ]);
});

test('judges every category on the median of its own scores', () => {
  const result = medianReport([
    report({ performance: 0.92, accessibility: 1, seo: 0.94 }),
    report({ performance: 0.99, accessibility: 0.9, seo: 0.93 }),
    report({ performance: 0.96, accessibility: 0.97, seo: 0.99 }),
  ]);

  assert.equal(result.categories.performance.score, 0.96);
  assert.equal(result.categories.accessibility.score, 0.97);
  assert.deepEqual(findShortfalls(result), ['seo: 94']);
  assert.equal(median([0.9, 1]), 0.95);
});

test('a category one run could not score fails, and no run is an error', () => {
  const result = medianReport([report({}), report({ seo: null }), report({})]);

  assert.deepEqual(findShortfalls(result), ['seo: no score']);
  assert.throws(() => median([]), /at least one value/);
});

test('measures the page once without counting it, then five times', async () => {
  const calls = [];
  const lines = [];

  const { reports, result } = await measurePage({
    runOnce: (index) => {
      calls.push(index);
      // The warm up is far below the floor: counted, it would not change the calls but the reports.
      return report({ performance: [0.1, 0.91, 0.97, 0.96, 0.85, 0.95][index] });
    },
    log: (line) => lines.push(line),
  });

  assert.equal(RUNS, 5);
  assert.deepEqual(calls, [0, 1, 2, 3, 4, 5]);
  assert.equal(reports.length, 5);
  assert.ok(reports.every((one) => one.categories.performance.score > 0.1));
  assert.equal(result.categories.performance.score, 0.95);
  assert.match(lines[0], /^warm up \(not counted\): performance=10 /);
  assert.match(lines.at(-1), /^median: performance=95 /);
});

test('counts nothing when the warm up fails', async () => {
  let runs = 0;

  await assert.rejects(
    measurePage({
      runOnce: () => {
        runs += 1;
        throw new Error('lighthouse exited with 1');
      },
    }),
    /exited with 1/,
  );
  assert.equal(runs, 1);
});

test('measures the pages of LIGHTHOUSE_URLS, or the one of LIGHTHOUSE_URL', () => {
  assert.deepEqual(
    urlsFromEnv({ LIGHTHOUSE_URLS: 'http://a/, http://a/vi ,', LIGHTHOUSE_URL: 'http://x/' }),
    ['http://a/', 'http://a/vi'],
  );
  assert.deepEqual(urlsFromEnv({ LIGHTHOUSE_URL: 'http://x/' }), ['http://x/']);
  assert.deepEqual(urlsFromEnv({}), ['http://localhost:3000/']);
});

test('measures the addresses of LIGHTHOUSE_URLS themselves, with no proxy, theme or mode', async () => {
  const asked = [];
  const pages = [];

  await measureAll({
    env: { LIGHTHOUSE_URLS: 'http://web:3000/,http://web:3000/cv', LIGHTHOUSE_RUNS: '1' },
    pages,
    runOnce: (url) => {
      asked.push(url);
      return report({});
    },
    log: () => {},
  });

  assert.deepEqual(asked, [
    'http://web:3000/',
    'http://web:3000/',
    'http://web:3000/cv',
    'http://web:3000/cv',
  ]);
  assert.deepEqual(
    pages.map((page) => page.label),
    ['http://web:3000/', 'http://web:3000/cv'],
  );
  const root = new URL('../../../', import.meta.url);
  for (const file of [
    'deploy/lighthouse/run.mjs',
    'scripts/lighthouse.ps1',
    'deploy/docker-compose.yml',
  ]) {
    const text = readFileSync(new URL(file, root), 'utf8');
    assert.doesNotMatch(
      text,
      /LIGHTHOUSE_(THEMES|MODES)|preferredColorScheme|createServer|Proxy\(/,
      file,
    );
  }
});

test('takes five runs unless LIGHTHOUSE_RUNS says otherwise', () => {
  assert.equal(runsFromEnv({}), 5);
  assert.equal(runsFromEnv({ LIGHTHOUSE_RUNS: '' }), 5);
  assert.equal(runsFromEnv({ LIGHTHOUSE_RUNS: '3' }), 3);
  assert.throws(() => runsFromEnv({ LIGHTHOUSE_RUNS: '0' }), /positive/);
  assert.throws(() => runsFromEnv({ LIGHTHOUSE_RUNS: 'many' }), /positive/);
});

const measured = (performance, audits = {}) => ({ ...report({ performance }), audits });
const page = (label, reports) => ({ label, reports, result: medianReport(reports) });

test('the summary gives the score of every page and what pulls the failed ones down', () => {
  const css = {
    id: 'unused-css-rules',
    score: 0,
    displayValue: 'Est savings of 160 KiB',
    details: { items: [{ url: 'http://x/site.css', wastedBytes: 163840 }] },
  };
  const paint = { id: 'first-contentful-paint', score: 0.6, numericValue: 2600 };
  const text = summaryMarkdown(
    [
      page('/', [measured(0.9, { css, paint, 'first-contentful-paint': paint })]),
      page('/cv', [measured(0.97, { css })]),
    ],
    { finished: true },
  );
  assert.match(text, /^# lighthouse: FAILED/);
  assert.match(text, /1 of 2 pages below 95/);
  assert.match(text, /\| \/ \| \*\*90\*\* \| 100 \| 100 \| 100 \| 2600 /);
  assert.match(text, /\| \/cv \| 97 \|/);
  assert.match(text, /unused-css-rules.*Est savings of 160 KiB/);
  assert.match(text, /http:\/\/x\/site\.css \(160 KiB\)/);
  assert.equal(text.match(/unused-css-rules/g).length, 1, 'only the failed page has details');
});

const timed = (benchmarkIndex, performance, lcp, tbt) => ({
  ...measured(performance, {
    'largest-contentful-paint': { id: 'largest-contentful-paint', score: 1, numericValue: lcp },
    'total-blocking-time': { id: 'total-blocking-time', score: 1, numericValue: tbt },
  }),
  environment: { benchmarkIndex },
});

test('the summary gives the benchmark index and the figures of every run', () => {
  const text = summaryMarkdown(
    [
      page('/', [
        timed(1000, 0.96, 2100, 40),
        timed(1100, 0.99, 1900, 20),
        timed(1200, 1, 1800, 10),
      ]),
    ],
    { finished: true },
  );

  assert.match(text, /benchmarkIndex \(min–max\)/);
  assert.match(text, /\| 1100 \(1000–1200\) \|/);
  assert.match(text, /\| \/ \| 96, 99, 100 \| 2100, 1900, 1800 \| 40, 20, 10 \|/);
  assert.doesNotMatch(text, /WARNING/);
  assert.match(text, /Quick run/);
});

test('warns under the title when the machine was more than 25 % apart', () => {
  const steady = [page('/', [timed(1000, 1, 1, 1), timed(1250, 1, 1, 1)])];
  const unsteady = [page('/', [timed(1000, 1, 1, 1)]), page('/cv', [timed(1251, 1, 1, 1)])];

  assert.equal(unsteadyMachine(steady), '');
  assert.match(unsteadyMachine(unsteady), /not steady \(benchmarkIndex 1000–1251/);
  assert.equal(
    summaryMarkdown(unsteady, { finished: true }).split('\n')[2],
    unsteadyMachine(unsteady),
  );
});

test('the summary of a run that stopped never reads as passed', () => {
  const pages = [page('/', [measured(1)])];
  assert.match(summaryMarkdown(pages, { finished: true }), /^# lighthouse: passed/);
  assert.match(summaryMarkdown(pages, { finished: false }), /^# lighthouse: NOT FINISHED/);
  assert.match(summaryMarkdown([], { finished: true }), /^# lighthouse: NOT FINISHED/);
  const stopped = summaryMarkdown(pages, { finished: false, error: 'lighthouse exited with 1' });
  assert.match(stopped, /lighthouse exited with 1/);
});

test('a weak audit is told once, with the runs it was weak in and the items of nested lists', () => {
  const nested = { items: [{ type: 'table', items: [{ node: { selector: 'a.brand' } }] }] };
  const weak = { id: 'label', score: 0, details: nested };
  const audits = weakAudits([
    measured(1, { weak }),
    measured(1, { weak }),
    measured(1, { weak: { id: 'label', score: 1 } }),
  ]);
  assert.deepEqual(audits, [{ id: 'label', runs: 2, score: 0, value: '', items: ['a.brand'] }]);
});

test('the summary is written to the folder, and a folder that cannot be written fails nothing', () => {
  const folder = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  const logs = [];
  try {
    writeSummary(folder, [page('/', [measured(1)])], { finished: true }, (line) => logs.push(line));
    assert.match(readFileSync(join(folder, 'summary.md'), 'utf8'), /^# lighthouse: passed/);
    assert.deepEqual(logs, []);
    writeSummary(join(folder, 'missing'), [], {}, (line) => logs.push(line));
    assert.equal(logs.length, 1);
    writeSummary(undefined, [], {}, (line) => logs.push(line));
    assert.equal(logs.length, 1, 'no folder asked for: nothing to say');
  } finally {
    rmSync(folder, { recursive: true });
  }
});
