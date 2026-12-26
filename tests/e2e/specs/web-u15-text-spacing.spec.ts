import { expect, test, type Page } from '@playwright/test';

// 12a: with the spacing a visitor may set (WCAG 1.4.12) nothing spills. The sample data has no figures for the home page, so
// the band of figures is drawn here with the markup of the server and long figures: what is measured is the layout.
const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

async function drawFigures(page: Page, figure: string): Promise<void> {
  await page.evaluate((value) => {
    const item = (label: string) =>
      `<li><a href="#"><b>${value}</b><span class="pf-l">${label}</span><small>Sample project</small></a></li>`;
    const band = document.createElement('section');
    band.className = 'pf';
    band.innerHTML = `<div class="wrap"><ul class="pf-g">${['Sample users', 'Sample orders a day', 'Sample devices'].map(item).join('')}</ul></div>`;
    document.querySelector('main')!.append(band);
  }, figure);
}

const pageWidth = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

const columns = (page: Page) =>
  page
    .locator('.pf-g > li')
    .evaluateAll(
      (items) => new Set(items.map((li) => Math.round(li.getBoundingClientRect().x))).size,
    );

for (const [path, figure] of [
  ['/', '40,000'],
  ['/vi', '40.000'],
] as const) {
  for (const width of [320, 390]) {
    test(`the home page holds wider text spacing, ${path} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: SPACING });
      await drawFigures(page, figure);

      expect(await pageWidth(page)).toBeLessThanOrEqual(0);
      const spilled = await page.locator('.pf-g > li').evaluateAll(
        (items) =>
          items.filter((li) => {
            const b = li.querySelector('b')!;
            const range = document.createRange();
            range.selectNodeContents(b);
            return (
              li.scrollWidth > li.clientWidth ||
              range.getBoundingClientRect().right > li.getBoundingClientRect().right + 1
            );
          }).length,
      );
      expect(spilled, 'figures wider than their cell').toBe(0);
      const me = await page
        .locator('.hz-me')
        .evaluate((el) => [el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight]);
      expect(Math.max(...me), 'the label of the back end spills').toBeLessThanOrEqual(0);
    });
  }

  test(`the figures stay in two columns at the usual spacing, ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path, { waitUntil: 'networkidle' });
    await drawFigures(page, '1,200');
    expect(await columns(page)).toBe(2);
  });
}

for (const path of ['/cv', '/vi/cv', '/projects', '/vi/projects']) {
  test(`no sideways scroll with wider text spacing, ${path} at 320`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: SPACING });
    expect(await pageWidth(page)).toBeLessThanOrEqual(0);
  });
}

// The list of figures is clipped to hide the line of the first cell of a row; the frame of the focus of a link, 9 px around it
// (an outline of 3 px, 6 px away), has to stay inside what is left.
const FRAME = 9;

const frameCut = (page: Page) =>
  page.evaluate((frame) => {
    const link = document.activeElement!;
    const list = link.closest('.pf-g')!;
    // inset(top right bottom left), with the short forms of CSS.
    const [top = 0, right = top, bottom = top, left = right] = (
      getComputedStyle(list).clipPath.match(/-?[\d.]+(?=px)/g) ?? []
    ).map(Number);
    const box = list.getBoundingClientRect();
    const own = link.getBoundingClientRect();
    return {
      outline: getComputedStyle(link).outlineStyle,
      cut: Math.max(
        box.left + left - (own.left - frame),
        box.top + top - (own.top - frame),
        own.right + frame - (box.right - right),
        own.bottom + frame - (box.bottom - bottom),
      ),
    };
  }, FRAME);

for (const width of [390, 1440]) {
  test(`the frame of the focus of a figure is whole at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await drawFigures(page, '1,200');
    await page.evaluate(() => {
      const before = document.createElement('button');
      before.id = 'before-figures';
      before.textContent = 'start';
      document.querySelector('.pf-g')!.before(before);
    });
    await page.locator('#before-figures').focus();

    // The first cell, and on a narrow screen the third, which starts the second row.
    for (const cell of [1, 2, 3]) {
      await page.keyboard.press('Tab');
      if (cell === 2 || (cell === 3 && width !== 390)) continue;
      const found = await frameCut(page);
      expect(found.outline, `cell ${cell} shows its focus`).toBe('solid');
      expect(found.cut, `pixels cut off the frame of cell ${cell}`).toBeLessThanOrEqual(0);
    }
  });
}
