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
