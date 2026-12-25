import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
} from '../support/page-checks';

// u5-media, public site: a project without a cover keeps its layout without a picture, and the cover of a project that
// has one is checked by admin-u6-media.spec.ts (it sets one through the admin, since the sample data has none). Here:
// the stand-in, no gap on the page of the project, an unknown image is a 404 and the page keeps its Content Security
// Policy (`img-src 'self' data:`).

test('a project without a cover shows the drawn stand-in in its row and no photo on its page', async ({
  page,
}) => {
  await page.goto('/projects');
  const row = page.locator('[data-testid^="project-link-"]').first();
  await expect(row).toBeVisible();
  // The thumb is decoration (hidden from screen readers) and holds the drawing of the kind of system, not an <img>.
  const thumb = row.locator('.thumb');
  await expect(thumb).toHaveAttribute('aria-hidden', 'true');
  await expect(thumb.locator('svg')).toHaveCount(1);
  await expect(thumb.locator('img')).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);

  await row.click();
  await expect(page.getByTestId('project-page')).toBeVisible();
  await expect(page.getByTestId('project-cover')).toHaveCount(0);
  await expect(page.getByTestId('project-cover-fallback')).toHaveCount(0);
  await expect(page.getByTestId('project-figure').locator('img')).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});

test('the file of an unknown image is a 404 problem and never a page', async ({ request }) => {
  const response = await request.get('/api/public/media/00000000-0000-7000-8000-00000000dead.webp');

  expect(response.status()).toBe(404);
  expect(response.headers()['content-type']).toContain('application/problem+json');
});

test('the Content Security Policy of the site still allows only its own images and data', async ({
  request,
}) => {
  const response = await request.get('/');

  expect(response.headers()['content-security-policy']).toContain("img-src 'self' data:");
});
