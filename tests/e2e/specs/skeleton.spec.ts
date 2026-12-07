import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

const adminUrl = process.env.ADMIN_URL ?? 'http://admin:8080';

/** A "#rrggbb" token as the browser reports a computed colour. */
function cssColor(hex: string): string {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${channels.join(', ')})`;
}

/** `--pf-background` of the public site (`web-theme.css`), light and dark. */
const webBackground = { light: '#fafafa', dark: '#0a0a0a' } as const;

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`home page, ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('shows the home page without accessibility or policy violations', async ({ page }) => {
      const violations = await watchPolicyViolations(page);

      const response = await page.goto('/');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // The page follows the operating system, so look at what is painted. The public site has its
      // own neutral palette (`apps/web/src/app/web-theme.css`, `--pf-background`); the shared
      // design tokens keep the admin colours.
      await expect(page.locator('body')).toHaveCSS(
        'background-color',
        cssColor(webBackground[colorScheme]),
      );
      await expectNoSeriousAccessibilityViolations(page);
      await expectNoHorizontalOverflow(page);
      expect(violations).toEqual([]);
    });
  });
}

test('an unknown path shows the 404 page', async ({ page }) => {
  const violations = await watchPolicyViolations(page);

  const response = await page.goto('/this-page-does-not-exist');

  expect(response?.status()).toBe(404);
  await expect(page.getByTestId('not-found')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
  await page.getByTestId('not-found-home').click();
  await expect(page.getByTestId('hero')).toBeVisible();
  expect(violations).toEqual([]);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`admin placeholder, ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('starts with its runtime configuration and passes the checks', async ({ page }) => {
      const violations = await watchPolicyViolations(page);

      await page.goto(`${adminUrl}/`);

      await expect(page.getByTestId('admin-ready')).toBeVisible();
      await expectNoSeriousAccessibilityViolations(page);
      await expectNoHorizontalOverflow(page);
      expect(violations).toEqual([]);
    });
  });
}
