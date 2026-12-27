import { expect, test, type Page } from '@playwright/test';

// The look of the public site, held against pictures of the site itself (ADR-0046). The pictures are of the sample data:
// after a change of design that was meant, write them again with `scripts/e2e.ps1 -UpdateSnapshots` and commit them.
// What changes by itself is covered or fixed: the year of the footer, the number of the contact slip (one a day), the day
// the privacy page was last written (the day the sample data was seeded), the map of the years (its "today" moves every
// month) and the Turnstile box.

const SCREENS = [
  ['home', '/'],
  ['projects', '/projects'],
  ['case', '/projects/sample-full'],
  ['cv', '/cv'],
  ['contact', '/contact'],
  ['privacy', '/privacy'],
  ['not-found', '/no-such-page'],
] as const;

const moving = (page: Page) => [
  page.locator('[data-parity="route-map"]'),
  page.getByTestId('contact-turnstile'),
];

async function open(page: Page, path: string): Promise<void> {
  // Idle first: a text changed before the page has taken over in the browser is put back by it.
  await page.goto(path, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    // The words of the pictures: the day they were taken.
    const day = document.documentElement.lang.startsWith('vi')
      ? '26 tháng 12, 2026'
      : '26 December 2026';
    const pinned: readonly [string, RegExp, string][] = [
      ['[data-testid="footer-copyright"]', /© \d{4}/, '© 2000'],
      ['#slipno', /\d{4}/, '2147'],
      ['[data-testid="privacy-updated"]', /\d{1,2} (tháng \d{1,2}, |[A-Z][a-z]+ )\d{4}/, day],
    ];
    const fix = () => {
      for (const [selector, changing, fixed] of pinned) {
        document.querySelectorAll(selector).forEach((line) => {
          const text = line.textContent ?? '';
          const held = text.replace(changing, fixed);
          if (held !== text) {
            line.textContent = held;
          }
        });
      }
    };
    fix();
    // And again if the page draws one of them once more.
    new MutationObserver(fix).observe(document.body, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
}

for (const width of [390, 1440]) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const [lang, prefix] of [
      ['en', ''],
      ['vi', '/vi'],
    ] as const) {
      const variant = `${width}-${scheme}-${lang}`;

      test.describe(variant, () => {
        test.use({
          viewport: { width, height: width === 390 ? 844 : 900 },
          colorScheme: scheme,
          contextOptions: { reducedMotion: 'reduce' },
        });

        for (const [screen, path] of SCREENS) {
          test(`${screen} looks as before`, async ({ page }) => {
            await open(page, `${prefix}${path}`.replace(/(.)\/$/, '$1'));

            await expect(page).toHaveScreenshot(`${screen}-${variant}.png`, {
              fullPage: true,
              mask: moving(page),
            });
          });
        }

        test('the footer looks as before', async ({ page }) => {
          await open(page, `${prefix}/privacy`);

          await expect(page.getByTestId('site-footer')).toHaveScreenshot(`footer-${variant}.png`);
        });

        test('the command palette looks as before', async ({ page }) => {
          await open(page, `${prefix}/projects`);
          // The key works once the page has taken over in the browser.
          await expect(async () => {
            await page.keyboard.press('Control+k');
            await expect(page.getByRole('dialog')).toBeVisible({ timeout: 1000 });
          }).toPass();

          await expect(page).toHaveScreenshot(`palette-${variant}.png`);
        });
      });
    }
  }
}
