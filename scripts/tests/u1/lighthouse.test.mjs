import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  categories,
  findShortfalls,
  FLOOR,
  measurePage,
  median,
  medianReport,
  RUNS,
  urlsFromEnv,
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

// u4-admin-shell: a configuration for each page.
import {
  ADMIN_BLOCKED_URL_PATTERNS,
  configFor,
  lighthouseArguments,
  summary,
} from '../../../deploy/lighthouse/run.mjs';

test('the five pages of the public site measure and enforce all four categories at 95', () => {
  for (const path of ['/', '/vi', '/projects', '/projects/sample-full', '/cv']) {
    const config = configFor(`http://web:3000${path}`);
    assert.deepEqual(config.measured, categories);
    assert.deepEqual(config.enforced, categories);
    assert.deepEqual(config.blockedUrlPatterns, []);
  }
});

test('the admin sign-in page measures all four categories but only accessibility blocks, and the widget is blocked', () => {
  const config = configFor('http://admin:8080/login');

  assert.deepEqual(config.measured, categories);
  assert.deepEqual(config.enforced, ['accessibility']);
  assert.deepEqual(config.blockedUrlPatterns, ['*challenges.cloudflare.com*']);
  assert.deepEqual(ADMIN_BLOCKED_URL_PATTERNS, ['*challenges.cloudflare.com*']);
});

test('the admin: performance 0.80 passes and accessibility 0.90 fails, at the same floor of 95', () => {
  const { enforced } = configFor('http://admin:8080/login');

  assert.deepEqual(findShortfalls(report({ performance: 0.8, seo: 0.7 }), FLOOR, enforced), []);
  assert.deepEqual(findShortfalls(report({ accessibility: 0.9 }), FLOOR, enforced), [
    'accessibility: 90',
  ]);
  assert.deepEqual(findShortfalls(report({ accessibility: 0.95 }), FLOOR, enforced), []);
});

test('the floor of a public page is not lowered by the admin configuration', () => {
  const { enforced } = configFor('http://web:3000/');

  assert.deepEqual(findShortfalls(report({ performance: 0.8 }), FLOOR, enforced), [
    'performance: 80',
  ]);
});

test('the run passes the measured categories and the blocked patterns to Lighthouse', () => {
  const admin = lighthouseArguments('http://admin:8080/login', '/tmp/out.json');
  const web = lighthouseArguments('http://web:3000/', '/tmp/out.json');

  assert.ok(admin.includes('--blocked-url-patterns=*challenges.cloudflare.com*'));
  assert.ok(admin.includes('--only-categories=performance,accessibility,best-practices,seo'));
  assert.ok(!web.some((argument) => argument.startsWith('--blocked-url-patterns')));
});

test('a median report and a summary can be limited to the categories that were measured', () => {
  const result = medianReport([report({}), report({}), report({})], ['accessibility']);

  assert.deepEqual(Object.keys(result.categories), ['accessibility']);
  assert.equal(summary(result, ['accessibility']), 'accessibility=100');
});
