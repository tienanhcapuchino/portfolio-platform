/* eslint-disable @typescript-eslint/no-explicit-any, no-empty -- the harness reads two untyped page snapshots */
/**
 * So bản local với prototype v7, từng route, từng khổ màn, sáng/tối, EN/VI.
 * Bước 1 (project "prototype"): đo prototype, ghi số đo + ảnh chụp vào __prototype__/.
 * Bước 2 (project "local"): đo bản local, so với số đo và ảnh của bước 1.
 * Chạy bằng scripts/design-parity.ps1.
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES, PROJECT_SLUGS, ROOT, sel, css, type Side } from './selectors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '__prototype__');
const PROBE = path.join(__dirname, 'probe.js');
const PROTO_URL = process.env.PARITY_PROTO_URL!; // file:///.../prototype.html, đặt trong playwright.parity.config.ts
const LOCAL_THEME_ATTR = process.env.PARITY_THEME_ATTR || 'data-theme'; // Claude Code kiểm lại tên attribute ThemeProvider đặt lên <html>
const VIEWPORTS: Record<string, { width: number; height: number }> = {
  m390: { width: 390, height: 844 },
  t768: { width: 768, height: 1024 },
  l1024: { width: 1024, height: 768 },
  l1366: { width: 1366, height: 650 },
  d1440: { width: 1440, height: 900 },
  w1920: { width: 1920, height: 1080 },
};
const PALETTES = [
  ['safety', 'safety'],
  ['blueprint', 'blueprint'],
  ['verdigris', 'verdigris'],
  ['arc', 'arc'],
] as const; // [mã prototype, mã repo]
const TOL = { pos: 3, size: 2, px: 1, fs: 0.5, lh: 1, ls: 0.2, color: 3 };
const only = (v: string | undefined) => (v ? v.split(',') : null);
const F = {
  route: only(process.env.PARITY_ROUTE),
  vp: only(process.env.PARITY_VP),
  mode: only(process.env.PARITY_MODE),
  lang: only(process.env.PARITY_LANG),
};
const pick = <T extends string>(all: T[], f: string[] | null) =>
  f ? all.filter((x) => f.includes(x)) : all;

const side = (): Side => test.info().project.name as Side;
const caseFile = (id: string) => path.join(OUT, id + '.json');

async function prepare(
  page: Page,
  s: Side,
  route: string,
  lang: 'en' | 'vi',
  mode: 'light' | 'dark',
  vp: string,
  palette?: readonly [string, string],
) {
  await page.setViewportSize(VIEWPORTS[vp]);
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' });
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00+07:00'));
  await page.addInitScript(() => {
    let a = 20261223;
    Math.random = () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    try {
      localStorage.clear();
    } catch {}
  });
  await page.addInitScript({ path: PROBE });
  // The photos come from the media store of the live site, which the local database lacks (its rows are seeded, its files are not),
  // and the run does not call the live site. Both sides are answered with the same file: the real photo when design-parity.ps1 found it
  // on this machine (PARITY_PHOTOS), else one stand-in picture.
  await page.route(/\/api\/public\/media\//, (route) => {
    const real = path.join(
      process.env.PARITY_PHOTOS ?? '',
      path.basename(new URL(route.request().url()).pathname),
    );
    return route.fulfill({
      path: process.env.PARITY_PHOTOS && fs.existsSync(real) ? real : PLACEHOLDER_PHOTO,
      contentType: 'image/webp',
    });
  });
  const r = ROUTES[route];
  if (s === 'prototype') {
    await page.goto(PROTO_URL + r.proto);
    if (lang === 'vi') await page.locator(css(s, 'lang-toggle')).first().click();
    // Ngoại lệ duy nhất chủ dự án đã duyệt (docs/work/261222-u15-public-site-v2.md): ô "Theme colour" ở footer là nút thử của
    // prototype, site không có. Bỏ đúng ô đó khỏi prototype trước khi đo, nên mọi thứ còn lại của footer và của trang được so đủ.
    await page.addStyleTag({ content: PROTOTYPE_ONLY });
  } else {
    await page.goto(r.local(lang));
    // The scripts of the page (the contents bar, the simulation) start when the page is hydrated; the prototype starts them at once.
    await page.waitForLoadState('networkidle');
  }
  if (mode === 'dark') await page.locator(css(s, 'theme-toggle')).first().click();
  // The pointer stays where the last click was and would leave that button in its hover state in the measure.
  await page.mouse.move(2, VIEWPORTS[vp].height - 2);
  if (palette)
    await page.evaluate(
      ([attr, val]) => document.documentElement.setAttribute(attr, val),
      s === 'prototype' ? ['data-p', palette[0]] : [LOCAL_THEME_ATTR, palette[1]],
    );
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 30));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(400);
  // The number of the slip is drawn at random: both sides show the same one.
  await page.evaluate(() => {
    const slip = document.getElementById('slipno');
    if (slip) slip.textContent = '0001';
  });
}

const PROTOTYPE_ONLY = '#foot .ft-pal { display: none !important; }';

// Thanh tab cố định chỉ che ảnh chụp tuỳ chỗ cuộn của từng bên, không phải khác biệt của trang: ẩn ở cả hai phía khi chụp.
const PLACEHOLDER_PHOTO = path.join(__dirname, 'placeholder-photo.webp');
const SHOT_STYLE = path.join(__dirname, 'shot.css');
// A block that is not the header: the header, fixed at the top, is hidden too, for the same reason.
const SHOT_STYLE_BLOCK = path.join(__dirname, 'shot-block.css');
const SHOT_STYLE_TABS = path.join(__dirname, 'shot-tabs.css');

// The time of a line of the message log is the time of the page: it is not compared (the milliseconds depend on how long the page took).
const masks = (page: Page, s: Side) => [
  page.locator(s === 'prototype' ? '#log .t' : '[data-parity="log-time"]'),
];

async function measure(page: Page, s: Side, keys: string[]) {
  const map = Object.fromEntries(keys.map((k) => [k, sel(s, k)]));
  return page.evaluate(
    ([m, root]) => ({
      ...(window as any).__parity.collect(m),
      text: (window as any).__parity.text(root),
    }),
    [map, s === 'prototype' ? ROOT.prototype : ROOT.local] as const,
  );
}

function near(a: number, b: number, t: number) {
  return Math.abs(a - b) <= t;
}
function colorNear(a: number[], b: number[]) {
  return a.every((v, i) => Math.abs(v - b[i]) <= TOL.color);
}

// The clock of the message log is the time of the page: its milliseconds depend on how long the page took to start, not on the code.
const noClock = (text: string) => text.replace(/(\d{2}:\d{2}:\d{2})\.\d{3}/g, '$1.mmm');

function compare(proto: any, local: any) {
  const errs: string[] = [];
  const pt = noClock(proto.text.join(' | ')),
    lt = noClock(local.text.join(' | '));
  if (pt !== lt)
    errs.push(`CHỮ KHÁC\n  prototype: ${pt.slice(0, 2000)}\n  local    : ${lt.slice(0, 2000)}`);
  if (local.page.w > local.page.vw)
    errs.push(`TRÀN NGANG: trang rộng ${local.page.w}px trên khung ${local.page.vw}px`);
  if (!near(proto.page.h, local.page.h, 8))
    errs.push(`CHIỀU CAO TRANG: prototype ${proto.page.h}px, local ${local.page.h}px`);
  for (const [k, p] of Object.entries<any>(proto.keys)) {
    const l = local.keys[k];
    if (!p) continue;
    if (!l) {
      errs.push(`THIẾU data-parity="${k}"`);
      continue;
    }
    const pb = p.box,
      lb = l.box;
    for (const d of ['x', 'y'] as const)
      if (!near(pb[d], lb[d], TOL.pos))
        errs.push(`${k}: vị trí ${d} prototype ${pb[d]} local ${lb[d]}`);
    for (const d of ['w', 'h'] as const)
      if (!near(pb[d], lb[d], TOL.size))
        errs.push(`${k}: kích thước ${d} prototype ${pb[d]} local ${lb[d]}`);
    for (const [prop, v] of Object.entries<any>(pb)) {
      if (['x', 'y', 'w', 'h'].includes(prop)) continue;
      const lv = lb[prop];
      if (Array.isArray(v)) {
        if (!colorNear(v, lv)) errs.push(`${k}: ${prop} prototype rgba(${v}) local rgba(${lv})`);
      } else if (typeof v === 'number') {
        if (!near(v, lv, TOL.px)) errs.push(`${k}: ${prop} prototype ${v} local ${lv}`);
      } else if (v !== lv) errs.push(`${k}: ${prop} prototype ${v} local ${lv}`);
    }
    const clock = noClock;
    const pool = new Map<string, any[]>();
    for (const r of l.runs) pool.set(clock(r.t), [...(pool.get(clock(r.t)) || []), r]);
    for (const r0 of p.runs) {
      const r = { ...r0, t: clock(r0.t) };
      const cand = pool.get(r.t);
      if (!cand || !cand.length) {
        errs.push(
          `${k}: không thấy đoạn chữ "${r.t.slice(0, 80)}" trong một phần tử riêng (chữ bị gộp/tách khác prototype?)`,
        );
        continue;
      }
      const q = cand.shift();
      const bad: string[] = [];
      if (r.ff !== q.ff) bad.push(`font ${r.ff}≠${q.ff}`);
      if (!near(r.fs, q.fs, TOL.fs)) bad.push(`cỡ ${r.fs}≠${q.fs}`);
      if (String(r.fw) !== String(q.fw)) bad.push(`đậm ${r.fw}≠${q.fw}`);
      if (r.fst !== q.fst) bad.push(`kiểu ${r.fst}≠${q.fst}`);
      if (r.lh === 'normal' || q.lh === 'normal' ? r.lh !== q.lh : !near(r.lh, q.lh, TOL.lh))
        bad.push(`dòng ${r.lh}≠${q.lh}`);
      if (!near(r.ls, q.ls, TOL.ls)) bad.push(`giãn chữ ${r.ls}≠${q.ls}`);
      if (r.tt !== q.tt) bad.push(`hoa/thường ${r.tt}≠${q.tt}`);
      if (r.td !== q.td) bad.push(`gạch ${r.td}≠${q.td}`);
      if (!colorNear(r.color, q.color)) bad.push(`màu rgba(${r.color})≠rgba(${q.color})`);
      if (bad.length) errs.push(`${k}: "${r.t.slice(0, 60)}": ${bad.join(', ')} (prototype≠local)`);
    }
  }
  return errs;
}

// Ảnh của một khối. Ở phía prototype, khối không chụp được (ẩn do cắt, đang chạy bằng JS nên không ổn định) thì bỏ qua, không làm hỏng ca đo:
// số đo đã ghi xong trước đó. Ở phía local vẫn là so sánh thật.
// Mỗi ảnh bỏ qua được ghi thành annotation; scripts/lib/pw-summary.mjs đếm và liệt kê, nên không có ảnh nào bị bỏ qua im lặng.
async function snap(loc: any, name: string, opts: any, s: Side) {
  const file = path.join(OUT, name.replace(/\./g, '-').replace(/-png$/, '.png'));
  if (s === 'prototype') {
    // A picture of an earlier run must not stand in for one that cannot be taken now.
    fs.rmSync(file, { force: true });
    try {
      await expect(loc).toHaveScreenshot(name, { ...opts, timeout: 12_000 });
    } catch {
      test.info().annotations.push({ type: 'not compared', description: name });
    }
    return;
  }
  if (!fs.existsSync(file)) {
    test.info().annotations.push({ type: 'not compared', description: name });
    return;
  }
  await expect.soft(loc).toHaveScreenshot(name, opts);
}

// Công tắc lỗi bằng click của DOM: trên màn hẹp thanh nút dính che ô tích nên click chuột thật không đổi được trạng thái.
async function setHold(box: any, want: boolean) {
  await box.evaluate((el: HTMLInputElement, on: boolean) => {
    if (el.checked !== on) el.click();
  }, want);
}

async function record(page: Page, id: string, keys: string[]) {
  const s = side();
  const m = await measure(page, s, keys);
  if (s === 'prototype') {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(caseFile(id), JSON.stringify(m));
  } else {
    expect(
      fs.existsSync(caseFile(id)),
      `Chưa có số đo prototype cho ${id}. Chạy bước 1 trước.`,
    ).toBeTruthy();
    const errs = compare(JSON.parse(fs.readFileSync(caseFile(id), 'utf8')), m);
    await test
      .info()
      .attach(id + '-diff.txt', { body: errs.join('\n') || 'Khớp', contentType: 'text/plain' });
    expect.soft(errs, errs.slice(0, 40).join('\n')).toEqual([]);
  }
  await expect.soft(page).toHaveScreenshot(id + '--page.png', {
    stylePath: SHOT_STYLE,
    fullPage: true,
    animations: 'disabled',
    caret: 'hide',
    mask: masks(page, s),
    maxDiffPixelRatio: 0.01,
  });
  for (const k of keys) {
    const loc = page.locator(css(s, k)).first();
    if (!(await loc.count()) || !(await loc.isVisible())) continue;
    // The same scroll position on both sides, and time for the contents bar to follow it (it marks the part in view by an observer).
    if (k !== 'header') {
      await loc.evaluate((el: Element) =>
        scrollTo(0, scrollY + el.getBoundingClientRect().top - 120),
      );
      await page.waitForTimeout(250);
    }
    await snap(
      loc,
      `${id}--${k}.png`,
      {
        stylePath: k === 'header' ? SHOT_STYLE : SHOT_STYLE_BLOCK,
        animations: 'disabled',
        caret: 'hide',
        mask: masks(page, s),
        maxDiffPixelRatio: 0.005,
      },
      s,
    );
  }
}

// 1. Mọi route × khổ màn × sáng/tối × EN/VI, bộ màu mặc định workshop
for (const route of pick(Object.keys(ROUTES), F.route))
  for (const vp of pick(Object.keys(VIEWPORTS), F.vp))
    for (const mode of pick(['light', 'dark'] as const as unknown as string[], F.mode) as (
      'light' | 'dark'
    )[])
      for (const lang of pick(['en', 'vi'], F.lang) as ('en' | 'vi')[])
        test(`trang ${route} ${vp} ${mode} ${lang}`, async ({ page }) => {
          await prepare(page, side(), route, lang, mode, vp);
          await record(page, `${route}.${vp}.${mode}.${lang}`, ROUTES[route].keys);
        });

// 2. Bốn bộ màu còn lại, sáng và tối, trang chủ và một case study
for (const pal of PALETTES)
  for (const mode of ['light', 'dark'] as const)
    for (const route of pick(['home', 'project-nvr-camera-alert-platform'], F.route))
      test(`bộ màu ${pal[1]} ${route} ${mode}`, async ({ page }) => {
        await prepare(page, side(), route, 'en', mode, 'd1440', pal);
        await record(page, `pal-${pal[1]}.${route}.${mode}`, ROUTES[route].keys);
      });

// 3. Mô phỏng: đi hết các bước, có và không bật công tắc lỗi, so chú thích + log + hình từng bước
for (const slug of PROJECT_SLUGS.filter((x) => !F.route || F.route.includes(`project-${x}`)))
  for (const vp of ['m390', 'd1440'])
    for (const hold of [false, true])
      test(`mô phỏng ${slug} ${vp}${hold ? ' bật lỗi' : ''}`, async ({ page }) => {
        const s = side();
        await prepare(page, s, 'project-' + slug, 'en', 'light', vp);
        const holdBox = page.locator(css(s, 'flow-hold'));
        if (hold) {
          if (!(await holdBox.count())) test.skip(true, 'dự án này không có công tắc lỗi');
        }
        await page.locator(css(s, 'flow-stage')).first().scrollIntoViewIfNeeded();
        const id = `flow.${slug}.${vp}${hold ? '.hold' : ''}`;
        const steps: string[][] = [];
        const N = 14; // đủ đi hết 10 bước, qua "Chạy lại" và quay vòng; hai phía làm đúng cùng một chuỗi thao tác
        for (let i = 0; i < N; i++) {
          if (hold && i === 1) await setHold(holdBox, true);
          if (hold && i === 10) await setHold(holdBox, false);
          await page.waitForTimeout(700);
          const shot = await page.evaluate(
            ([cap, log]) => [
              ...(window as any).__parity.text(cap),
              '||',
              ...(window as any).__parity.text(log),
            ],
            [sel(s, 'flow-caption'), sel(s, 'flow-log')],
          );
          steps.push(shot);
          await snap(
            page.locator(css(s, 'flow-stage')).first(),
            `${id}--s${i}.png`,
            {
              stylePath: SHOT_STYLE,
              animations: 'disabled',
              mask: masks(page, s),
              maxDiffPixelRatio: 0.005,
            },
            s,
          );
          await page.locator(css(s, 'flow-next')).first().click();
        }
        if (s === 'prototype') {
          fs.mkdirSync(OUT, { recursive: true });
          fs.writeFileSync(caseFile(id), JSON.stringify({ steps }));
        } else {
          const want = JSON.parse(fs.readFileSync(caseFile(id), 'utf8')).steps;
          expect
            .soft(steps.map((x) => noClock(x.join(' | '))))
            .toEqual(want.map((x: string[]) => noClock(x.join(' | '))));
        }
      });

// 4. Thanh tab dưới của điện thoại: bị ẩn ở mọi ảnh khác, nên có ca riêng, trang ở đầu ở cả hai phía
for (const route of pick(['home', 'projects', 'cv', 'contact', 'project-smart-cabinet'], F.route))
  for (const mode of pick(['light', 'dark'], F.mode) as ('light' | 'dark')[])
    for (const lang of pick(['en', 'vi'], F.lang) as ('en' | 'vi')[])
      test(`thanh tab ${route} ${mode} ${lang}`, async ({ page }) => {
        const s = side();
        await prepare(page, s, route, lang, mode, 'm390');
        const id = `tabs.${route}.${mode}.${lang}`;
        const { keys } = await measure(page, s, ['mobile-tabs']);
        if (s === 'prototype') fs.writeFileSync(caseFile(id), JSON.stringify(keys));
        else {
          const proto = JSON.parse(fs.readFileSync(caseFile(id), 'utf8'));
          const same = { page: { w: 0, h: 0, vw: 0 }, text: [] };
          const errs = compare({ ...same, keys: proto }, { ...same, keys });
          expect.soft(errs, errs.join('\n')).toEqual([]);
        }
        await snap(
          page.locator(css(s, 'mobile-tabs')).first(),
          `${id}.png`,
          {
            stylePath: SHOT_STYLE_TABS,
            animations: 'disabled',
            caret: 'hide',
            maxDiffPixelRatio: 0.005,
          },
          s,
        );
      });

// 5. Tường dụng cụ ở trang chủ: Mượn một món rồi Trả lại
for (const vp of F.route && !F.route.includes('home') ? [] : ['m390', 'd1440'])
  test(`tường dụng cụ ${vp}`, async ({ page }) => {
    const s = side();
    await prepare(page, s, 'home', 'en', 'light', vp);
    const shots: string[][] = [];
    for (const btn of ['wall-borrow', 'wall-return']) {
      // The prototype draws random numbers for other parts of the page before this click, the new page does not, so the generator
      // would hand the two a different tool. A fresh generator with the same seed makes the pick the same on both sides.
      await page.evaluate(() => {
        let a = 7;
        Math.random = () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      });
      await page.locator(css(s, btn)).first().click();
      await page.waitForTimeout(300);
      shots.push(
        await page.evaluate((c) => (window as any).__parity.text(c), sel(s, 'wall-caption')),
      );
      await expect
        .soft(page.locator(css(s, 'toolwall')).first())
        .toHaveScreenshot(`wall.${vp}.${btn}.png`, {
          stylePath: SHOT_STYLE,
          animations: 'disabled',
          maxDiffPixelRatio: 0.005,
        });
    }
    const id = `wall.${vp}`;
    if (s === 'prototype') {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(caseFile(id), JSON.stringify(shots));
    } else expect.soft(shots).toEqual(JSON.parse(fs.readFileSync(caseFile(id), 'utf8')));
  });

// 6. Bảng lệnh Ctrl K: mở bằng phím và bằng nút, tìm, mũi tên, Esc trả focus, bấm ra ngoài. Chữ tiếng Việt của bảng lệnh do i18n (prototype chỉ có tiếng Anh),
// nên ở EN so cả chữ và ảnh, ở VI chỉ so khung, cỡ chữ, màu và vị trí.
const PAL_KEYS = ['palette', 'palette-input', 'palette-list', 'palette-hint'];
for (const vp of pick(['m390', 'd1440'], F.vp))
  for (const mode of pick(['light', 'dark'] as const as unknown as string[], F.mode) as (
    'light' | 'dark'
  )[])
    for (const lang of pick(['en', 'vi'], F.lang) as ('en' | 'vi')[])
      test(`bảng lệnh ${vp} ${mode} ${lang}`, async ({ page }) => {
        if (F.route && !F.route.includes('palette')) test.skip(true, 'không nằm trong -Route');
        const s = side();
        await prepare(page, s, 'projects', lang, mode, vp);
        const button = page.locator(css(s, 'palette-button')).first();
        const box = () => page.locator(css(s, 'palette')).first();
        const shape = async (id: string) => {
          const m = await measure(page, s, PAL_KEYS);
          if (s === 'prototype') {
            fs.mkdirSync(OUT, { recursive: true });
            fs.writeFileSync(caseFile(id), JSON.stringify(m));
            return;
          }
          const proto = JSON.parse(fs.readFileSync(caseFile(id), 'utf8'));
          let errs = compare({ ...proto, text: [], keys: { ...proto.keys } }, { ...m, text: [] });
          if (lang === 'vi') errs = errs.filter((e) => !e.includes('không thấy đoạn chữ'));
          await test.info().attach(id + '-diff.txt', {
            body: errs.join('\n') || 'Khớp',
            contentType: 'text/plain',
          });
          expect.soft(errs, errs.slice(0, 40).join('\n')).toEqual([]);
        };
        const shot = async (name: string) => {
          if (lang === 'vi') return;
          await snap(
            box(),
            name,
            { animations: 'disabled', caret: 'hide', maxDiffPixelRatio: 0.005 },
            s,
          );
        };
        const id = `pal.${vp}.${mode}.${lang}`;

        // Mở bằng phím, từ nút của header (nút giữ focus để kiểm focus trả về).
        // On a phone the button is hidden on both sides (the shortcut is the way in), so the focus goes back to the page body.
        const hasButton = await button.isVisible();
        if (hasButton) await button.focus();
        await page.keyboard.press('Control+k');
        await expect(box()).toBeVisible();
        await page.waitForTimeout(300);
        await shape(`${id}.open`);
        await shot(`${id}--open.png`);
        await expect(page.locator(css(s, 'palette-input')).first()).toBeFocused();

        // Tìm: danh sách thu lại, dòng đầu được chọn.
        await page.keyboard.type(lang === 'en' ? 'pro' : 'pro');
        await page.waitForTimeout(200);
        await shape(`${id}.search`);
        await shot(`${id}--search.png`);

        // Mũi tên xuống hai lần.
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(150);
        await shape(`${id}.arrows`);
        await shot(`${id}--arrows.png`);

        // Esc: đóng, focus về nút.
        await page.keyboard.press('Escape');
        await expect(box()).toBeHidden();
        if (hasButton) await expect(button).toBeFocused();

        // Mở bằng nút, bấm ra ngoài thì đóng.
        if (hasButton) await button.click();
        else await page.keyboard.press('Control+k');
        await expect(box()).toBeVisible();
        await page.mouse.click(3, 3);
        await expect(box()).toBeHidden();
      });
