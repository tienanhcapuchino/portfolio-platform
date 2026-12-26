import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { configure, flowBlock, loanBlock } from '../../../packages/flow-sim/src/proto-stage';

// Lot 13: the words of the simulations stay readable on a narrow screen. The sample data has one simulation and no cabinet, so
// the other pictures are drawn here with the code of the site and put where the simulation of the sample project is: the words
// of the pictures are in that code, the scenario only counts the steps.

const STEPS = 10;
const FIGURES = [
  ['envelope', { renderer: 'envelope' }],
  ['pc-grid', { renderer: 'pc-grid' }],
  ['two-tanks', { renderer: 'two-tanks' }],
  ['factory', { renderer: 'systems', scene: 'factory' }],
  ['nvr', { renderer: 'systems', scene: 'nvr' }],
  ['lanes', { renderer: 'systems', scene: 'lanes' }],
] as const;
// What sticks to the screen and would cover a picture of a figure.
const BARE = '.site-header, .tab-bar, .flow-cap, .flow-ctl { visibility: hidden !important; }';
type Figure = (typeof FIGURES)[number][0] | 'cabinet';

// The smallest size of each picture at 768 and 1440 before lot 13 (measured by this spec on 35e4a8c).
const BEFORE: Record<string, number> = {
  'en 768 envelope': 14.63,
  'en 768 factory': 12.0,
  'en 768 lanes': 10.5,
  'en 768 nvr': 15.6,
  'en 768 pc-grid': 12.94,
  'en 768 two-tanks': 14.63,
  'en 1440 envelope': 19.83,
  'en 1440 factory': 16.23,
  'en 1440 lanes': 14.23,
  'en 1440 nvr': 13.27,
  'en 1440 pc-grid': 17.54,
  'en 1440 two-tanks': 19.83,
  'vi 768 envelope': 14.63,
  'vi 768 factory': 12.0,
  'vi 768 lanes': 10.5,
  'vi 768 nvr': 15.6,
  'vi 768 pc-grid': 12.94,
  'vi 768 two-tanks': 14.63,
  'vi 1440 envelope': 19.83,
  'vi 1440 factory': 16.23,
  'vi 1440 lanes': 14.23,
  'vi 1440 nvr': 13.27,
  'vi 1440 pc-grid': 17.54,
  'vi 1440 two-tanks': 19.83,
};

function markup(figure: Figure, lang: 'en' | 'vi'): string {
  const words = ['Step', 'What happens at this step.'];
  const steps = Array.from({ length: STEPS }, () => ({
    en: words,
    vi: words,
    btn: ['Next', 'Tiếp'],
    log: [],
    p: [0, 0],
    on: [],
    run: [],
  }));
  const flows = Object.fromEntries(
    FIGURES.map(([name, flow]) => [`${name}-sample`, { ...flow, steps }]),
  );
  configure({ lang, reduce: true, flows, loan: steps });
  return figure === 'cabinet' ? loanBlock() : flowBlock(`${figure}-sample`);
}

async function open(page: Page, lang: 'en' | 'vi', width: number): Promise<void> {
  await page.setViewportSize({ width, height: width === 320 ? 640 : width === 360 ? 740 : 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${lang === 'vi' ? '/vi' : ''}/projects/sample-full`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({ content: '* { transition: none !important; }' });
  await page.evaluate(async () => document.fonts.ready);
}

async function place(page: Page, figure: Figure, lang: 'en' | 'vi'): Promise<void> {
  await page.locator('.flow').evaluate(
    (el, html) => {
      el.outerHTML = html;
    },
    markup(figure, lang),
  );
}

/** The classes of step k, as `firstPicture` gives those of step 0: all words that step shows, and lit boxes. */
async function step(page: Page, k: number, hold: string | null): Promise<void> {
  await page.evaluate(
    ([at, cls]) => {
      for (const svg of Array.from(document.querySelectorAll('.flow .stg'))) {
        svg.classList.remove('no-stock', 'db-down');
        if (cls) svg.classList.add(cls);
        svg.querySelectorAll('[data-from],[data-to]').forEach((el) => {
          const e = el as SVGElement;
          e.classList.toggle('vis', at! >= +(e.dataset.from ?? -1) && at! <= +(e.dataset.to ?? 99));
        });
        svg.querySelectorAll('[data-show]').forEach((e) => {
          e.classList.toggle('vis', +(e as SVGElement).dataset.show! === at);
        });
      }
      document.querySelector('.loan-cab')?.setAttribute('data-st', String(at! % 5));
    },
    [k, hold] as const,
  );
}

interface Found {
  /** The smallest size on screen of a word that shows, in CSS pixels; 99 when nothing shows. */
  readonly smallest: number;
  readonly problems: string[];
}

const measure = (page: Page): Promise<Found> =>
  page.evaluate(() => {
    let smallest = 99;
    const problems: string[] = [];
    const shows = (el: Element): boolean => {
      for (let e: Element | null = el; e && e.tagName !== 'BODY'; e = e.parentElement) {
        const css = getComputedStyle(e);
        if (css.display === 'none' || css.visibility === 'hidden' || Number(css.opacity) < 0.05) {
          return false;
        }
      }
      return true;
    };
    const pictures = Array.from(document.querySelectorAll('.flow .stg, .loan-cab svg'));
    for (const svg of pictures) {
      if (getComputedStyle(svg).display === 'none') continue;
      const frame = svg.getBoundingClientRect();
      const holders = Array.from(
        svg.querySelectorAll(
          '.g-n rect.bg, .g-w rect.bg, rect.rc-tile, .sg-badge rect, rect.lc-lcd, rect.sg-card',
        ),
      )
        .filter(shows)
        .map((r) => r.getBoundingClientRect());
      const words = (Array.from(svg.querySelectorAll('text')) as SVGTextElement[]).filter(
        (t) => t.textContent!.trim() !== '' && shows(t),
      );
      const boxes = words.map((t) => {
        const ctm = t.getScreenCTM()!;
        const size = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(ctm.c, ctm.d);
        smallest = Math.min(smallest, size);
        const r = t.getBoundingClientRect();
        // The box of a line of text has room above and below the letters that lines next to it share.
        const air = size * 0.22;
        return {
          name: `${t.getAttribute('class') ?? 'text'} "${t.textContent}"`,
          size,
          left: r.left,
          right: r.right,
          top: r.top + air,
          bottom: r.bottom - air,
        };
      });
      boxes.forEach((box, i) => {
        // Lines of one word group are at least one letter apart, or their accents touch.
        const gap = parseFloat(getComputedStyle(words[i]!).fontSize);
        if (
          Array.from(words[i]!.querySelectorAll('tspan[dy]')).some(
            (l) => Number(l.getAttribute('dy')) < gap,
          )
        ) {
          problems.push(`lines too close: ${box.name}`);
        }
        if (box.size < 12) problems.push(`small ${box.size.toFixed(2)}px: ${box.name}`);
        if (box.left < frame.left - 1 || box.right > frame.right + 1) {
          problems.push(`outside the picture: ${box.name}`);
        }
        const x = (box.left + box.right) / 2;
        const y = (box.top + box.bottom) / 2;
        const holder = holders
          .filter((h) => x > h.left && x < h.right && y > h.top && y < h.bottom)
          .sort((a, b) => a.width * a.height - b.width * b.height)[0];
        if (holder && (box.left < holder.left - 1 || box.right > holder.right + 1)) {
          problems.push(`wider than its box: ${box.name}`);
        }
        // The letters keep clear of the lower edge of their box (2 units of the drawing at least).
        if (holder && (box.top < holder.top - 1 || box.bottom > holder.bottom - 2)) {
          problems.push(`taller than its box: ${box.name}`);
        }
        for (const other of boxes.slice(i + 1)) {
          if (
            Math.min(box.right, other.right) - Math.max(box.left, other.left) > 1 &&
            Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
          ) {
            problems.push(`over another word: ${box.name} and ${other.name}`);
          }
        }
      });
    }
    return { smallest, problems };
  });

/** Every step of a figure, and the states where something is out of order. */
async function walk(page: Page): Promise<Found> {
  let smallest = 99;
  const problems = new Set<string>();
  for (const hold of [null, 'no-stock', 'db-down']) {
    for (let k = 0; k < STEPS; k++) {
      await step(page, k, hold);
      const found = await measure(page);
      smallest = Math.min(smallest, found.smallest);
      found.problems.forEach((p) => problems.add(p));
    }
  }
  return { smallest: Math.round(smallest * 100) / 100, problems: [...problems] };
}

function report(name: string, lines: string[]): void {
  const folder = path.resolve('test-results', 'lo13');
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, `${name}.txt`), `${lines.join('\n')}\n`);
}

const scroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const lang of ['en', 'vi'] as const) {
  for (const width of [320, 360, 390]) {
    test(`the words of the phone pictures can be read, ${lang} at ${width}`, async ({ page }) => {
      test.setTimeout(120_000);
      await open(page, lang, width);
      const table: string[] = [];
      const problems: string[] = [];
      // The simulation of the page itself first, stepped with its own button.
      const own = page.locator('.flow');
      let smallest = 99;
      // "Step 1 / 6": as many clicks as there are steps after the first.
      const count = Number((await own.locator('#flow-n').textContent())!.split('/')[1]);
      for (let k = 0; k < count; k++) {
        if (k > 0) await own.locator('#flow-next').dispatchEvent('click');
        const found = await measure(page);
        smallest = Math.min(smallest, found.smallest);
        problems.push(...found.problems.map((p) => `page: ${p}`));
      }
      table.push(`${lang}\t${width}\tpage\t${smallest.toFixed(2)}`);

      for (const figure of [...FIGURES.map(([name]) => name), 'cabinet' as const]) {
        await open(page, lang, width);
        await place(page, figure, lang);
        const found = await walk(page);
        table.push(`${lang}\t${width}\t${figure}\t${found.smallest.toFixed(2)}`);
        problems.push(...found.problems.map((p) => `${figure}: ${p}`));
        expect.soft(await scroll(page), `${figure} scrolls sideways`).toBeLessThanOrEqual(0);
        if (width === 320 && figure !== 'cabinet') {
          await step(page, figure === 'pc-grid' ? 3 : STEPS - 1, null);
          await page
            .locator('.flow-stage')
            .screenshot({ path: `test-results/lo13/${figure}-320-${lang}.png`, style: BARE });
        }
        if (width === 320 && figure === 'cabinet') {
          await step(page, 3, null);
          await page
            .locator('.loan-cab')
            .screenshot({ path: `test-results/lo13/cabinet-320-${lang}.png`, style: BARE });
        }
        if (width < 368 && figure !== 'cabinet') {
          // Under 23rem the frame of the picture reaches both edges of the screen.
          const picture = await page
            .locator('.flow .stg.nr')
            .evaluate((s) => s.getBoundingClientRect().width);
          expect.soft(Math.round(picture), `width of ${figure}`).toBe(width);
        }
      }
      report(`sizes-${lang}-${width}`, table);
      expect([...new Set(problems)]).toEqual([]);
    });
  }

  for (const width of [768, 1440]) {
    test(`the words are no smaller on a wider screen, ${lang} at ${width}`, async ({ page }) => {
      await open(page, lang, width);
      const table: string[] = [];
      for (const figure of FIGURES.map(([name]) => name)) {
        await open(page, lang, width);
        await place(page, figure, lang);
        const { smallest } = await walk(page);
        table.push(`${lang}\t${width}\t${figure}\t${smallest.toFixed(2)}`);
        const before = BEFORE[`${lang} ${width} ${figure}`];
        if (before !== undefined) {
          expect.soft(smallest, figure).toBeGreaterThanOrEqual(before - 0.01);
        }
      }
      report(`sizes-${lang}-${width}`, table);
    });
  }
}

// The wider frame of 13b keeps the way the page follows the simulation on a phone.
test('the caption stays under the header and the lit part below it at 320', async ({ page }) => {
  await open(page, 'en', 320);
  const count = Number((await page.locator('#flow-n').textContent())!.split('/')[1]);
  for (let k = 1; k < count; k++) {
    await page.locator('#flow-next').dispatchEvent('click');
    await expect(page.locator('#flow-n')).toContainText(`${k + 1} / ${count}`);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const head = document.querySelector('.site-header')!.getBoundingClientRect().bottom;
            const caption = document.querySelector('.flow-cap')!.getBoundingClientRect();
            const lit = Array.from(document.querySelectorAll('.flow .stg.nr .lit'))
              .filter((e) => !e.matches('.g-a'))
              .map((e) => e.getBoundingClientRect().top);
            return {
              captionUnderHeader: caption.top >= head - 1,
              litBelowCaption: lit.length === 0 || Math.min(...lit) >= caption.bottom - 1,
            };
          }),
        { message: `step ${k + 1}` },
      )
      .toEqual({ captionUnderHeader: true, litBelowCaption: true });
  }
});
