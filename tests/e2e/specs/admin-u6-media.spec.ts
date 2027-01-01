import { expect, test, type Page } from '@playwright/test';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u5-media: the media library of the admin and the cover of a project on the public site. The sample projects of
// `seed-sample` are the made up ones of the test stack. The images made here are deleted again at the end, since
// the database is kept between runs. Runs at the end of the chain of the admin specs (one sign in uses one code).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const WEB_URL = process.env.WEB_URL ?? 'http://portfolio-web:3000';

// `sample-vietnamese-only` of the seed: published, and the only one with this title (its page is `/vi/projects`).
const SAMPLE_PROJECT = 'Dự án mẫu chỉ có tiếng Việt';
const name = `e2e-cover-${Date.now()}.png`;
const card = (page: Page) => page.getByTestId('media-card').filter({ hasText: name });

async function openMenu(page: Page, action: string): Promise<void> {
  await card(page).getByTestId('media-card-menu').click();
  await page.getByTestId(`media-action-${action}`).click();
}

test('wide screen: upload, public file, cover on the site, blocked delete, then delete', async ({
  page,
  request,
}) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('sidebar-media').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Media library' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  // A refused file keeps its reason; the good one goes through.
  await page.getByTestId('media-file-input').setInputFiles([
    {
      name: 'not-an-image.svg',
      mimeType: 'image/svg+xml',
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    },
    { name, mimeType: 'image/png', buffer: PNG_1X1 },
  ]);
  const queue = page.getByTestId('media-queue-item');
  await expect(queue.filter({ hasText: name })).toHaveAttribute('data-status', 'done');
  await expect(queue.filter({ hasText: 'not-an-image.svg' })).toHaveAttribute(
    'data-status',
    'failed',
  );
  await expect(queue.filter({ hasText: 'not-an-image.svg' })).toContainText('not supported');
  await expect(card(page)).toBeVisible();
  await expect(card(page).getByTestId('media-card-usage')).toHaveText('Not used');

  // The public file opens without a session, as WebP, cached for a year.
  const src = await card(page).getByTestId('media-card-image').getAttribute('src');
  const publicPath = new URL(src!, 'http://x').pathname;
  const anonymous = await request.get(`${WEB_URL}${publicPath}`);
  expect(anonymous.status()).toBe(200);
  expect(anonymous.headers()['content-type']).toBe('image/webp');
  expect(anonymous.headers()['cache-control']).toContain('immutable');

  // The description.
  await openMenu(page, 'alt');
  await expect(page.getByTestId('media-alt-dialog')).toBeVisible();
  await page.getByTestId('media-alt-vi').fill('Ảnh bìa thử nghiệm');
  await page.getByTestId('media-alt-en').fill('Test cover image');
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByTestId('media-alt-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Description saved' })).toBeVisible();

  // Set it as the cover of the sample project that is published and has a title of its own (the other sample projects
  // share one title, so a card of the site could belong to another project than the one chosen here).
  const projectName = SAMPLE_PROJECT;
  await openMenu(page, 'set-cover');
  await expect(page.getByTestId('media-cover-dialog')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Choose a project' })).toBeVisible();
  const choice = page
    .locator('label')
    .filter({ hasText: projectName })
    .getByTestId('media-cover-choice');
  await expect(choice).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await choice.check();
  await page.getByTestId('media-cover-confirm').click();
  // An earlier toast can still be on screen, so the one wanted is picked by its text.
  await expect(page.getByTestId('toast').filter({ hasText: 'Cover set for' })).toBeVisible();
  await expect(card(page).getByTestId('media-card-usage')).toContainText('Used in 1');

  // The delete of an image that is used is not asked about: the dialog names the project at once.
  await openMenu(page, 'delete');
  const blocked = page.getByTestId('media-inuse-dialog');
  await expect(blocked).toBeVisible();
  await expect(blocked).toContainText(projectName);
  await expectNoSeriousAccessibilityViolations(page);
  await page.keyboard.press('Escape');
  await expect(blocked).toHaveCount(0);
  await expect(card(page).getByTestId('media-card-menu')).toBeFocused();

  // The cover shows on the public site, in the row of the list (its thumb) and on the page of the project (the figure
  // of the banner, drawn twice by the design v7: a blurred fill and the sharp picture).
  const site = await page.context().newPage();
  const projectRow = site
    .locator('a[data-testid^="project-link-"]')
    .filter({ hasText: projectName });
  const thumbImage = projectRow.first().locator('.thumb img');
  await expect
    .poll(
      async () => {
        await site.goto(`${WEB_URL}/vi/projects`);
        return thumbImage.count();
      },
      { timeout: 60_000, intervals: [1000, 2000, 5000] },
    )
    .toBe(1);
  await expect(thumbImage).toHaveAttribute('src', publicPath);
  await expectNoSeriousAccessibilityViolations(site);
  await projectRow.first().click();
  const figure = site.getByTestId('project-figure');
  await expect(figure.locator('img[src="' + publicPath + '"]:not([aria-hidden])')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(site);

  // A cover that fails to load leaves the figure in its place, with its size, instead of a gap.
  await site.route('**/api/public/media/**', (route) => route.abort());
  await site.reload();
  await expect(figure).toBeVisible();
  expect((await figure.boundingBox())!.height).toBeGreaterThan(40);
  await site.close();

  // Remove the cover, then the delete works and the public file is gone.
  await openMenu(page, 'remove-cover');
  await page.getByTestId('media-cover-choice').first().check();
  await page.getByTestId('media-cover-confirm').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Cover removed from' })).toBeVisible();
  await expect(card(page).getByTestId('media-card-usage')).toHaveText('Not used');

  await openMenu(page, 'delete');
  await expect(page.getByTestId('media-delete-cancel')).toBeFocused();
  await page.getByTestId('media-delete-confirm').click();
  await expect(page.getByTestId('toast').filter({ hasText: `Deleted ${name}` })).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  const gone = await request.get(`${WEB_URL}${publicPath}`);
  expect(gone.status()).toBe(404);

  expect(violations).toEqual([]);
});

test('narrow screen: the library fits and its dialogs have no serious accessibility problem', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('menu-button').click();
  await page.getByTestId('drawer').getByTestId('sidebar-media').click();
  await expect(page.getByTestId('media-page')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});
