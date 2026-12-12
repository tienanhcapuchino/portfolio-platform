import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
} from '../support/page-checks';

// u5-media, public site: a project without a cover keeps its layout without a picture, and the cover of a project that
// has one is checked by admin-u6-media.spec.ts (it sets one through the admin, since the sample data has none). Here:
// the stand-in, no gap on the page of the project, an unknown image is a 404 and the page keeps its Content Security
// Policy (`img-src 'self' data:`).

test('a project without a cover shows the stand-in in its card and nothing on its page', async ({
  page,
}) => {
  await page.goto('/projects');
  const card = page.locator('[data-testid^="project-card-"]').first();
  await expect(card).toBeVisible();
  await expect(card.getByTestId('media-placeholder')).toHaveAttribute('aria-hidden', 'true');
  await expect(card.getByTestId('media-image')).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);

  await card.locator('a[data-testid^="project-link-"]').click();
  await expect(page.getByTestId('project-page')).toBeVisible();
  await expect(page.getByTestId('project-cover')).toHaveCount(0);
  await expect(page.getByTestId('project-cover-fallback')).toHaveCount(0);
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
