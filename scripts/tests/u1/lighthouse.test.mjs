import assert from 'node:assert/strict';
import { test } from 'node:test';
import { categories, findShortfalls, FLOOR } from '../../../deploy/lighthouse/run.mjs';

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
