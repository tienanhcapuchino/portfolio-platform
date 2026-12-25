// Copies from the prototype v7 the CSS rules of the classes a page uses, in the order they are written, so the winner of every
// property is the same as in the prototype (it stacks rounds of overrides). Run: node scripts/build-proto-css.mjs <page>
//   page: home | ...   (the class list of each page is below)
// Writes apps/web/src/app/<page>-v7.css. Not part of the build: the output is committed and read by the parity run.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const store = path.join(root, 'node_modules/.pnpm');
const postcssDir = fs
  .readdirSync(store)
  .filter((d) => d.startsWith('postcss@'))
  .sort()
  .pop();
const postcss = require(path.join(store, postcssDir, 'node_modules/postcss'));

const page = process.argv[2] ?? 'home';
const SHARED = new Set([
  'btn',
  'wrap',
  'vh',
  'primary',
  'on',
  'in',
  'now',
  'out',
  'end',
  'cur',
  'dk',
  'd',
  'w12',
  'rv',
  'live',
  'done',
  'two',
  'pages',
  'five',
  'mine',
  'sh',
  'ft',
  'fl',
  'nb',
]);
const PAGES = {
  home: `bd d-after d-cta d-end d-head d-link d-off d-org d-rh d-roles d-sec d-split d-sys d-sys-s d-sys-sum d-sys-t d-sys-w d-when dg dg-b dg-fan dg-flow dg-h dg-j dg-k dg-l dg-n dg-now dg-pages dg-row dg-st dg-then ds hp hz hz-b hz-cap hz-g hz-h hz-line hz-me hz-p hz-pk hz-run hz-t mp pf pf-g pf-l rm rm-br rm-k rm-plot rm-s rm-today rm-tracks rm-y sg sg-g sg-slip sg-top sp tl tw-hole tw-lip tw-screw w-board w-btns w-face w-id w-more w-name w-role w-svg wk wk-sec wk-t x-skills s-work s-exp s-off s-skills s-borrow hz-line w-borrow w-cap w-return ph pages two five mine rv d w12 dk`,
};
const source = fs.readFileSync(
  path.join(root, 'docs/public-site-redesign/v2/prototype.html'),
  'utf8',
);
const css = source.slice(source.indexOf('<style>') + 7, source.indexOf('</style>'));
// `site`: every class of the prototype but those of the frame (header, crumbs, tab bar, palette, footer), which `frame.css` and
// `palette.css` write for the markup of the app. The prototype is one sheet, so the pages share its cascade.
const FRAME = new Set(
  'hdr crumb crumbs tabs brand nav tools ibtn skip pal pal-box hint toast foot b-cmd b-lang b-theme back home-t'.split(
    ' ',
  ),
);
if (page === 'site') {
  const all = new Set(
    [...css.matchAll(/(?<![\w-])[.#]([A-Za-z_][\w-]*)/g)]
      .map((m) => m[1])
      .filter((t) => !/^\d/.test(t) && !FRAME.has(t)),
  );
  PAGES.site = [...all].join(' ');
}
const own = new Set(PAGES[page].split(/\s+/));
const allowed = new Set([...own, ...SHARED]);
const tree = postcss.parse(css);

const THEMES = {
  concrete: 'workshop',
  safety: 'safety',
  blueprint: 'blueprint',
  verdigris: 'verdigris',
  arc: 'arc',
  cobalt: null,
  forest: null,
};
const tokens = (selector) =>
  [...selector.matchAll(/(?<![\w-])([.#])([A-Za-z_][\w-]*)/g)].map((m) => m[2]);

function keepSelector(selector) {
  if (/\[data-route/.test(selector)) return false;
  // The pictures of the case studies show and hide their parts by these attributes alone.
  if (page === 'site' && /^\[data-(from|to|show)\]$/.test(selector.trim())) return true;
  const found = tokens(selector).filter((t) => !/^\d/.test(t));
  const real = found.filter((t) => t !== 'night');
  return real.length > 0 && real.some((t) => own.has(t)) && real.every((t) => allowed.has(t));
}

function translate(selector) {
  // html.night X -> html.dark X, also after a theme (html[data-p='x'].night) ; html[data-p='x'] -> html[data-theme='y']
  // `html` stays `html` and `:root` stays `:root`, so the specificity of every rule is the one of the prototype: `:root.night` is
  // stronger than `html[data-p]`, `html.night` is not. Written as `html.dark`, a `:root.night` rule lost to a later light rule.
  let s = selector
    .replace(/html\[data-p='(\w+)'\]/g, (_, p) =>
      THEMES[p] ? `html[data-theme='${THEMES[p]}']` : 'html[data-theme="__skip__"]',
    )
    .replace(/html\[data-p\]/g, 'html[data-theme]')
    .replace(/(html|:root)((?:\[data-theme[^\]]*\])?)\.night/g, '$1$2.dark');
  return s;
}

// The root in dark mode, with or without a theme before it.
const DARK = /(html|:root)((?:\[data-theme[^\]]*\])?)\.dark/;

const out = [];
const used = new Set();
function walk(nodes, emit) {
  for (const node of nodes) {
    if (node.type === 'rule') {
      const sels = node.selectors
        .filter(keepSelector)
        .map(translate)
        .filter((s) => !s.includes('__skip__'));
      if (!sels.length) continue;
      const clone = node.clone({ selectors: sels });
      clone.raws.before = '\n';
      // Approved difference (owner, 25 December 2026): the focus ring takes the accent colour, because the signal colour of
      // the prototype has less than 3:1 on a light page.
      clone.walkDecls('outline', (d) => {
        d.value = d.value.replace('3px solid var(--signal)', '3px solid var(--acc)');
      });
      clone.walkDecls(/^animation/, (d) => d.value.split(/[\s,]+/).forEach((w) => used.add(w)));
      emit(clone);
      const dark = sels.filter((x) => DARK.test(x));
      if (dark.length) {
        // The same rule when the visitor made no choice and the system is dark.
        const sys = node.clone({
          selectors: dark.map((x) => x.replace(DARK, '$1$2:not(.light)')),
        });
        sys.raws.before = '\n';
        const wrap = postcss.atRule({ name: 'media', params: '(prefers-color-scheme: dark)' });
        wrap.raws.before = '\n';
        wrap.append(sys);
        emit(wrap);
      }
    } else if (node.type === 'atrule' && /^(media|supports|container)$/.test(node.name)) {
      const inner = [];
      walk(node.nodes ?? [], (n) => inner.push(n));
      if (inner.length) {
        const clone = node.clone({ nodes: [] });
        inner.forEach((n) => clone.append(n));
        clone.raws.before = '\n';
        emit(clone);
      }
    }
  }
}
walk(tree.nodes, (n) => out.push(n));

// The bundler merges rules that have the same selector and keeps the last value without its `!important`; the prototype's
// winner is the earlier `!important`. A later plain declaration of a property that an earlier rule of the same selector made
// important is shadowed in the prototype, so it is dropped here and the merge cannot change the winner.
{
  const important = new Map();
  for (const n of out) {
    if (n.type !== 'rule') continue;
    const key = n.selector;
    n.walkDecls((d) => {
      if (d.important) {
        important.set(`${key}|${d.prop}`, true);
      } else if (important.has(`${key}|${d.prop}`)) {
        d.remove();
      }
    });
  }
}

const keyframes = [];
tree.walkAtRules('keyframes', (k) => {
  if (used.has(k.params)) keyframes.push(k.toString());
});

// The same rule under `.dark` also applies when the visitor made no choice and the system is dark.
const withSystem = out.flatMap((n) => {
  const text = n.toString();
  return [text];
});

const header = `/* Generated by scripts/build-proto-css.mjs from the prototype v7 (${page}); do not edit by hand. Rules of the classes of this page, in prototype order. */\n`;
const body = withSystem.join('\n') + '\n' + keyframes.join('\n') + '\n';
const target = path.join(root, `apps/web/src/app/${page}-v7.css`);
fs.writeFileSync(target, header + body);

const defined = new Set(
  [
    ...fs
      .readFileSync(path.join(root, 'apps/web/src/app/tokens-v7.css'), 'utf8')
      .matchAll(/(--[\w-]+)\s*:/g),
  ].map((m) => m[1]),
);
for (const f of ['frame.css', 'shared.css', 'globals.css']) {
  for (const m of fs
    .readFileSync(path.join(root, 'apps/web/src/app', f), 'utf8')
    .matchAll(/(--[\w-]+)\s*:/g))
    defined.add(m[1]);
}
for (const m of body.matchAll(/(--[\w-]+)\s*:/g)) defined.add(m[1]);
const missing = new Set(
  [...body.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]).filter((v) => !defined.has(v)),
);
console.log(
  `${out.length} rules -> ${path.relative(root, target)} (${(body.length / 1024).toFixed(1)} KB)`,
);
console.log(
  'variables used and not defined in tokens/frame/shared/globals/this file:',
  [...missing].join(' ') || 'none',
);
