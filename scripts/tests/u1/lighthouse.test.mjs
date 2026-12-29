import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  categories,
  DEFAULT_CELL,
  findShortfalls,
  FLOOR,
  matrixFromEnv,
  measurePage,
  median,
  medianReport,
  MODES,
  pagesOfCell,
  RUNS,
  startThemeProxy,
  summaryMarkdown,
  THEMES,
  urlsFromEnv,
  weakAudits,
  withTheme,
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

test('warms the page up once, then measures it five times', async () => {
  const calls = [];
  const lines = [];

  const { reports, result } = await measurePage({
    warmUp: async () => calls.push('warm up'),
    runOnce: (index) => {
      calls.push(`run ${index}`);
      return report({ performance: [0.91, 0.97, 0.96, 0.85, 0.95][index - 1] });
    },
    log: (line) => lines.push(line),
  });

  assert.equal(RUNS, 5);
  assert.deepEqual(calls, ['warm up', 'run 1', 'run 2', 'run 3', 'run 4', 'run 5']);
  assert.equal(reports.length, 5);
  assert.equal(result.categories.performance.score, 0.95);
  assert.match(lines.at(-1), /^median: performance=95 /);
});

test('measures nothing when the warm up fails', async () => {
  let runs = 0;

  await assert.rejects(
    measurePage({
      warmUp: async () => {
        throw new Error('warming up answered 503');
      },
      runOnce: () => (runs += 1),
    }),
    /503/,
  );
  assert.equal(runs, 0);
});

test('measures the pages of LIGHTHOUSE_URLS, or the one of LIGHTHOUSE_URL', () => {
  assert.deepEqual(
    urlsFromEnv({ LIGHTHOUSE_URLS: 'http://a/, http://a/vi ,', LIGHTHOUSE_URL: 'http://x/' }),
    ['http://a/', 'http://a/vi'],
  );
  assert.deepEqual(urlsFromEnv({ LIGHTHOUSE_URL: 'http://x/' }), ['http://x/']);
  assert.deepEqual(urlsFromEnv({}), ['http://localhost:3000/']);
});

test('measures five themes in two modes unless the environment narrows it', () => {
  assert.deepEqual(THEMES, ['workshop', 'safety', 'blueprint', 'verdigris', 'arc']);
  assert.deepEqual(MODES, ['light', 'dark']);
  assert.equal(matrixFromEnv({}).length, 10);
  assert.equal(matrixFromEnv({ LIGHTHOUSE_THEMES: '', LIGHTHOUSE_MODES: '' }).length, 10);
  assert.deepEqual(matrixFromEnv({ LIGHTHOUSE_THEMES: 'safety, arc', LIGHTHOUSE_MODES: 'dark' }), [
    { theme: 'safety', mode: 'dark' },
    { theme: 'arc', mode: 'dark' },
  ]);
  assert.throws(() => matrixFromEnv({ LIGHTHOUSE_THEMES: 'neon' }), /neon/);
  assert.throws(() => matrixFromEnv({ LIGHTHOUSE_MODES: 'sepia' }), /sepia/);
});

test('measures every page in the default look and the home page in the other nine pairs', () => {
  const urls = ['http://a/', 'http://a/vi', 'http://a/cv'];
  assert.deepEqual(pagesOfCell(DEFAULT_CELL, urls), urls);
  assert.deepEqual(pagesOfCell({ theme: 'workshop', mode: 'dark' }, urls), ['http://a/']);
  assert.deepEqual(pagesOfCell({ theme: 'blueprint', mode: 'light' }, urls), ['http://a/']);
});

test('puts the theme in the root element and nowhere else', () => {
  const body = '<body data-theme="workshop"></body></html>';
  assert.equal(
    withTheme(`<html lang="en" data-theme="workshop" class="x">${body}`, 'verdigris'),
    `<html lang="en" data-theme="verdigris" class="x">${body}`,
  );
  const bare = '<html lang="en"><body></body></html>';
  assert.equal(withTheme(bare, 'verdigris'), bare);
});

test('answers the web pages with the theme put in and passes other files through', async () => {
  const web = createServer((request, response) => {
    if (request.url === '/app.js') {
      response.setHeader('content-type', 'text/javascript');
      response.end('data-theme="workshop"');
      return;
    }
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.end('<html data-theme="workshop"><body>page</body></html>');
  });
  await new Promise((done) => web.listen(0, '127.0.0.1', done));
  const proxy = await startThemeProxy(`http://127.0.0.1:${web.address().port}`, 'safety');
  try {
    const page = await (await fetch(`${proxy.origin}/`)).text();
    assert.equal(page, '<html data-theme="safety"><body>page</body></html>');
    const script = await (await fetch(`${proxy.origin}/app.js`)).text();
    assert.equal(script, 'data-theme="workshop"');
  } finally {
    await proxy.close();
    await new Promise((done) => web.close(done));
  }
});

test('forwards only paths of the measured site, never a full address or another host', async () => {
  let asked = 0;
  const server = () =>
    createServer((request, response) => {
      asked += 1;
      response.end('<html></html>');
    });
  const web = server();
  const other = server();
  await new Promise((done) => web.listen(0, '127.0.0.1', done));
  await new Promise((done) => other.listen(0, '127.0.0.1', done));
  const proxy = await startThemeProxy(`http://127.0.0.1:${web.address().port}`, 'safety');
  // `fetch` cannot send these request targets, `http.request` can.
  const status = (path) =>
    new Promise((done, fail) => {
      const { hostname, port } = new URL(proxy.origin);
      httpRequest({ hostname, port, path }, (response) => {
        response.resume();
        done(response.statusCode);
      })
        .on('error', fail)
        .end();
    });
  try {
    const away = `127.0.0.1:${other.address().port}`;
    for (const path of [`http://${away}/`, `//${away}/`, `/\\${away}/`, '/\\']) {
      assert.equal(await status(path), 400, path);
    }
    assert.equal(asked, 0);
  } finally {
    await proxy.close();
    await new Promise((done) => web.close(done));
    await new Promise((done) => other.close(done));
  }
});

test('compresses text like the web does, and leaves images and plain requests alone', async () => {
  const types = { '/': 'text/html; charset=utf-8', '/a.css': 'text/css', '/p.webp': 'image/webp' };
  const web = createServer((request, response) => {
    response.setHeader('content-type', types[request.url]);
    response.end('<html data-theme="workshop">'.repeat(200));
  });
  await new Promise((done) => web.listen(0, '127.0.0.1', done));
  const proxy = await startThemeProxy(`http://127.0.0.1:${web.address().port}`, 'safety');
  const encoding = async (path, accepted) => {
    const response = await fetch(`${proxy.origin}${path}`, {
      headers: { 'accept-encoding': accepted },
    });
    // fetch unpacks the answer: a broken one would throw here.
    assert.ok((await response.text()).startsWith('<html data-theme='));
    return response.headers.get('content-encoding');
  };
  try {
    assert.equal(await encoding('/', 'gzip, deflate, br'), 'gzip');
    assert.equal(await encoding('/a.css', 'gzip'), 'gzip');
    assert.equal(await encoding('/p.webp', 'gzip'), null);
    assert.equal(await encoding('/', 'identity'), null);
  } finally {
    await proxy.close();
    await new Promise((done) => web.close(done));
  }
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
      page('/ [workshop, light]', [measured(0.9, { css, paint, 'first-contentful-paint': paint })]),
      page('/cv [workshop, light]', [measured(0.97, { css })]),
    ],
    { finished: true },
  );
  assert.match(text, /^# lighthouse: FAILED/);
  assert.match(text, /1 of 2 pages below 95/);
  assert.match(text, /\| \/ \[workshop, light\] \| \*\*90\*\* \| 100 \| 100 \| 100 \| 2600 /);
  assert.match(text, /\| \/cv \[workshop, light\] \| 97 \|/);
  assert.match(text, /unused-css-rules.*Est savings of 160 KiB/);
  assert.match(text, /http:\/\/x\/site\.css \(160 KiB\)/);
  assert.equal(text.match(/unused-css-rules/g).length, 1, 'only the failed page has details');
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
