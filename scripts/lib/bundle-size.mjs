// Size of the JavaScript a visitor downloads for each page of the web (U3 budget: 150 KB per page,
// gzip). It reads the build output of Next.js: the chunks every page loads plus the chunks of the
// page itself, each counted once. Run by scripts/check-bundle-size.ps1 after a build.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

export const BUDGET_BYTES = 150 * 1024;
// The admin is one Vite single page: everything its `index.html` and its chunks load counts.
export const ADMIN_BUDGET_BYTES = 250 * 1024;
export const ADMIN_PDF_BUDGET_BYTES = 550 * 1024;

/** The chunk lists of one page, from its `page_client-reference-manifest.js`. */
export function entryChunks(manifestSource) {
  const global = { __RSC_MANIFEST: {} };
  new Function('globalThis', manifestSource)(global);
  const chunks = new Set();
  for (const page of Object.values(global.__RSC_MANIFEST)) {
    for (const files of Object.values(page.entryJSFiles ?? {})) {
      for (const file of files) {
        chunks.add(file);
      }
    }
  }
  return [...chunks];
}

export function gzipSize(path) {
  return gzipSync(readFileSync(path)).length;
}

/** Every page (`page.js`) of the app router that has a client reference manifest. */
export function findPages(appDirectory, prefix = '') {
  const pages = [];
  for (const entry of readdirSync(appDirectory)) {
    const full = join(appDirectory, entry);
    if (!statSync(full).isDirectory()) {
      if (entry === 'page_client-reference-manifest.js') {
        pages.push({ route: prefix || '/', manifest: full });
      }
      continue;
    }
    pages.push(...findPages(full, `${prefix}/${entry}`));
  }
  return pages;
}

export function measure(nextDirectory) {
  const build = JSON.parse(readFileSync(join(nextDirectory, 'build-manifest.json'), 'utf8'));
  // The polyfills are `nomodule`: current browsers never download them, so they are not counted.
  const shared = [...(build.rootMainFiles ?? [])];
  const results = [];
  for (const page of findPages(join(nextDirectory, 'server', 'app'))) {
    const files = new Set([...shared, ...entryChunks(readFileSync(page.manifest, 'utf8'))]);
    let bytes = 0;
    for (const file of files) {
      const path = join(nextDirectory, file);
      if (existsSync(path)) {
        bytes += gzipSize(path);
      }
    }
    results.push({ route: page.route, bytes });
  }
  return results.sort((a, b) => b.bytes - a.bytes);
}

// PDF.js of the CV preview (U12) is loaded only by that screen: its chunk and its worker have a budget of their own.
const isPdfJs = (name) => name.startsWith('pdfjs-') || name.startsWith('pdf.worker');

/** Gzip size of the JavaScript of a Vite build (`dist/assets`): everything but PDF.js, then PDF.js when there is any. */
export function measureViteDist(distDirectory) {
  const assets = join(distDirectory, 'assets');
  const files = existsSync(assets)
    ? readdirSync(assets).filter((name) => /\.m?js$/.test(name))
    : [];
  if (files.length === 0) {
    throw new Error(`no JavaScript file in ${assets}`);
  }
  const total = (names) => names.reduce((sum, name) => sum + gzipSize(join(assets, name)), 0);
  const results = [
    {
      route: 'admin (all chunks)',
      bytes: total(files.filter((name) => !isPdfJs(name))),
      budget: ADMIN_BUDGET_BYTES,
    },
  ];
  const pdf = files.filter(isPdfJs);
  if (pdf.length > 0) {
    results.push({ route: 'admin (PDF.js)', bytes: total(pdf), budget: ADMIN_PDF_BUDGET_BYTES });
  }
  return results;
}

/** The results over their own budget, or over `budget` when they name none. */
export function overBudget(results, budget = BUDGET_BYTES) {
  return results.filter((result) => result.bytes > (result.budget ?? budget));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const directory = process.argv[2];
  if (!directory) {
    console.error(
      'usage: node bundle-size.mjs <path of the .next directory> | --admin <path of dist>',
    );
    process.exit(2);
  }
  if (directory === '--admin') {
    const dist = process.argv[3];
    if (!dist) {
      console.error('usage: node bundle-size.mjs --admin <path of the admin dist directory>');
      process.exit(2);
    }
    const adminResults = measureViteDist(dist);
    for (const result of adminResults) {
      console.log(`${(result.bytes / 1024).toFixed(1).padStart(7)} KB  ${result.route}`);
    }
    const over = overBudget(adminResults);
    if (over.length > 0) {
      for (const result of over) {
        console.error(`${result.route} is over the budget of ${result.budget / 1024} KB`);
      }
      process.exit(1);
    }
    console.log('the admin is within its budgets');
    process.exit(0);
  }
  const results = measure(directory);
  for (const result of results) {
    console.log(`${(result.bytes / 1024).toFixed(1).padStart(7)} KB  ${result.route}`);
  }
  const failed = overBudget(results);
  if (failed.length > 0) {
    console.error(
      `over the budget of ${BUDGET_BYTES / 1024} KB: ${failed.map((f) => f.route).join(', ')}`,
    );
    process.exit(1);
  }
  console.log(`all ${results.length} pages are within ${BUDGET_BYTES / 1024} KB`);
}
