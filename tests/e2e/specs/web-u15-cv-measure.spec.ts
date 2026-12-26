import { expect, test } from '@playwright/test';

// 12b: a line of the CV page stays short enough to read on a wide screen. The sample texts are short, so a long one is written
// into a paragraph and a point the page already drew.
const LONG = 'Thiết kế và vận hành hệ thống nhận đơn, đồng bộ dữ liệu giữa nhà máy và kho. '.repeat(
  5,
);

for (const path of ['/cv', '/vi/cv']) {
  for (const width of [390, 1440]) {
    test(`the measure of the CV text, ${path} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: 'networkidle' });
      for (const selector of ['.sheetcv .role-body p', '.sheetcv .role-body li']) {
        const measure = await page
          .locator(selector)
          .first()
          .evaluate((el, text) => {
            el.textContent = text;
            const zero = document.createElement('span');
            zero.style.cssText = 'position:absolute;visibility:hidden;white-space:pre';
            zero.textContent = '0'.repeat(100);
            el.append(zero);
            const one = zero.getBoundingClientRect().width / 100;
            zero.remove();
            const column = el.closest('.in')!;
            return {
              characters: el.clientWidth / one,
              left: column.clientWidth - el.clientWidth,
            };
          }, LONG);
        // 14c: 68ch. Barlow is narrow, so a column of 72 zeros held up to 92 letters, past the 65 to 90 a reader follows.
        expect(measure.characters, selector).toBeLessThanOrEqual(69);
        if (width === 390) {
          // A narrow screen keeps the whole column.
          expect(measure.left, selector).toBeLessThanOrEqual(32);
        }
      }
    });
  }
}
