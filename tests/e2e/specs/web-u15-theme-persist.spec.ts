import { expect, test } from '@playwright/test';

// U15: the colour mode that the visitor chose is kept on reload and on another page.

test('the light mode that was chosen stays after a reload and on another page', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  const toggle = page.getByTestId('theme-toggle').first();

  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(html).toHaveClass(/\blight\b/);
  expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');

  await page.reload();
  await expect(html).toHaveClass(/\blight\b/);
  await expect(html).not.toHaveClass(/\bdark\b/);

  await page.goto('/projects');
  await expect(html).toHaveClass(/\blight\b/);
});

test('the dark mode that was chosen stays after a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByTestId('theme-toggle').first().click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
});
