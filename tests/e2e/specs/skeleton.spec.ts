import { expect, test, type Page } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

const adminUrl = process.env.ADMIN_URL ?? 'http://admin:8080';

/** What the browser computes for `--paper`, the surface colour of the public site (`tokens-v7.css`) in the current mode. */
async function paperColor(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--paper)';
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`home page, ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('shows the home page without accessibility or policy violations', async ({ page }) => {
      const violations = await watchPolicyViolations(page);

      const response = await page.goto('/');

      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      // The page follows the operating system, so look at what is painted: the body takes the `--paper`
      // of the theme in force (the choice of the owner, so the value is read from the page, not written here).
      // It must also differ between the modes (a page that ignores the mode would pass the first check alone).
      const paper = await paperColor(page);
      expect(paper).not.toBe('');
      await expect(page.locator('body')).toHaveCSS('background-color', paper);
      const luminance = paper
        .match(/\d+/g)!
        .slice(0, 3)
        .reduce((sum, channel) => sum + Number(channel), 0);
      expect(colorScheme === 'dark' ? luminance < 384 : luminance > 384).toBe(true);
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
  test.describe(`admin login page, ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('starts with its runtime configuration and passes the checks', async ({ page }) => {
      const violations = await watchPolicyViolations(page);

      await page.goto(`${adminUrl}/`);

      await expect(page.getByTestId('login-form')).toBeVisible();
      await expectNoSeriousAccessibilityViolations(page);
      await expectNoHorizontalOverflow(page);
      expect(violations).toEqual([]);
    });
  });
}
