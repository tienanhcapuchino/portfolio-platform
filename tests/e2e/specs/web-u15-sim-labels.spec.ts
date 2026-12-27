import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { BARE, FIGURES, STEPS, measure, open, place, step, walk } from '../support/sim-pictures';
import { SPACING } from '../support/layout-measures';

// Lot 13: the words of the simulations stay readable on a narrow screen. The sample data has one simulation and no cabinet, so
// the other pictures are drawn here with the code of the site and put where the simulation of the sample project is: the words
// of the pictures are in that code, the scenario only counts the steps.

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

// Lot 16: with the spacing a visitor may set (WCAG 1.4.12) every word of every picture stays in its frame.
for (const lang of ['en', 'vi'] as const) {
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const width of [320, 390]) {
      test(`the pictures hold wider text spacing, ${lang} ${colorScheme} at ${width}`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        await page.emulateMedia({ colorScheme });
        const problems: string[] = [];
        for (const figure of [...FIGURES.map(([name]) => name), 'cabinet' as const]) {
          await open(page, lang, width);
          await page.addStyleTag({ content: SPACING });
          await place(page, figure, lang);
          const found = await walk(page);
          problems.push(...found.problems.map((p) => `${figure}: ${p}`));
        }
        expect(problems).toEqual([]);
      });
    }
  }
}
