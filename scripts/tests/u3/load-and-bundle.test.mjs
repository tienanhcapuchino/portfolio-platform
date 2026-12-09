import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  ADMIN_BUDGET_BYTES,
  BUDGET_BYTES,
  entryChunks,
  findPages,
  measure,
  measureViteDist,
  overBudget,
} from '../../lib/bundle-size.mjs';
import { pagesFor, percentile } from '../../../deploy/load/web-load.mjs';

test('the percentile takes the nearest rank and is 0 for no value', () => {
  assert.equal(
    percentile(
      Array.from({ length: 100 }, (_, i) => 100 - i),
      0.95,
    ),
    95,
  );
  assert.equal(percentile([7], 0.95), 7);
  assert.equal(percentile([], 0.95), 0);
});

test('the load covers both languages of every kind of page', () => {
  const paths = pagesFor(50).map((page, n) => page(n));

  assert.equal(paths.length, 8);
  assert.ok(paths.some((path) => path === '/'));
  assert.ok(paths.some((path) => path === '/vi'));
  assert.ok(paths.some((path) => path.startsWith('/vi/projects/sample-scale-project-')));
  assert.equal(pagesFor(3)[4](3), '/projects/sample-scale-project-001');
});

test('the budget is 150 KB and only what is over it fails', () => {
  assert.equal(BUDGET_BYTES, 150 * 1024);
  assert.deepEqual(
    overBudget([
      { route: '/a', bytes: BUDGET_BYTES },
      { route: '/b', bytes: BUDGET_BYTES + 1 },
    ]),
    [{ route: '/b', bytes: BUDGET_BYTES + 1 }],
  );
});

function fakeBuild(files) {
  const directory = mkdtempSync(join(tmpdir(), 'u3-bundle-'));
  mkdirSync(join(directory, 'static', 'chunks'), { recursive: true });
  mkdirSync(join(directory, 'server', 'app', '[locale]', 'cv'), { recursive: true });
  writeFileSync(
    join(directory, 'build-manifest.json'),
    JSON.stringify({
      rootMainFiles: ['static/chunks/main.js'],
      polyfillFiles: ['static/chunks/poly.js'],
    }),
  );
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(directory, 'static', 'chunks', name), content);
  }
  const manifest = (route, chunks) =>
    `globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {};\nglobalThis.__RSC_MANIFEST["${route}"] = ${JSON.stringify({ entryJSFiles: { a: chunks, b: chunks } })};`;
  writeFileSync(
    join(directory, 'server', 'app', '[locale]', 'page_client-reference-manifest.js'),
    manifest('/[locale]/page', ['static/chunks/a.js']),
  );
  writeFileSync(
    join(directory, 'server', 'app', '[locale]', 'cv', 'page_client-reference-manifest.js'),
    manifest('/[locale]/cv/page', ['static/chunks/a.js', 'static/chunks/b.js']),
  );
  return directory;
}

test('counts shared and page chunks once, ignores polyfills, and lists every page', () => {
  const noise = (n) => Buffer.from(Array.from({ length: n }, (_, i) => (i * 7919) % 251));
  const directory = fakeBuild({
    'main.js': noise(2000),
    'poly.js': noise(5000),
    'a.js': noise(1000),
    'b.js': noise(1000),
  });

  const results = measure(directory);

  assert.deepEqual(
    results.map((r) => r.route),
    ['/[locale]/cv', '/[locale]'],
  );
  assert.ok(results[0].bytes > results[1].bytes);
  assert.equal(findPages(join(directory, 'server', 'app')).length, 2);
  assert.deepEqual(
    entryChunks(
      'globalThis.__RSC_MANIFEST = {}; globalThis.__RSC_MANIFEST["/x"] = {"entryJSFiles":{"m":["c1","c2"],"n":["c2"]}};',
    ).sort(),
    ['c1', 'c2'],
  );
});

test('the admin budget counts every script of the Vite build and refuses an empty build', () => {
  const dist = mkdtempSync(join(tmpdir(), 'admin-dist-'));
  assert.throws(() => measureViteDist(dist), /no JavaScript file/);
  mkdirSync(join(dist, 'assets'));
  writeFileSync(join(dist, 'assets', 'index.js'), 'console.log(1);'.repeat(100));
  writeFileSync(join(dist, 'assets', 'index.css'), 'body{}'.repeat(1000));

  const results = measureViteDist(dist);

  assert.equal(results.length, 1);
  assert.ok(results[0].bytes > 0 && results[0].bytes < 1024);
  assert.equal(overBudget(results, ADMIN_BUDGET_BYTES).length, 0);
  assert.equal(
    overBudget([{ route: 'admin', bytes: ADMIN_BUDGET_BYTES + 1 }], ADMIN_BUDGET_BYTES).length,
    1,
  );
});
