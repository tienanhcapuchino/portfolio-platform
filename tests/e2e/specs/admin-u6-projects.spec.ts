import { expect, test, type Page } from '@playwright/test';
import { adminUrl } from '../support/admin-account';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u6-admin-content: the project list and editor of the admin. A project is made, saved, published in one language
// and then the other, moved to the trash and deleted for good; a second tab changes it in between (a version conflict),
// and a text that was not saved comes back from the browser copy. The made up project has a name of its own and is
// erased at the end, since the database is kept between runs. Runs in the chain of the admin specs (one sign in uses
// one code), after the media spec.
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const WEB_URL = process.env.WEB_URL ?? 'http://portfolio-web:3000';
const stamp = Date.now();
const title = `E2E content ${stamp}`;
const slug = `e2e-content-${stamp}`;

const row = (page: Page) => page.getByTestId('project-row').filter({ hasText: title });

async function fillLanguage(page: Page, lang: 'en' | 'vi', text: string): Promise<void> {
  await page.getByTestId(`project-tabs-${lang}`).click();
  if (lang === 'vi') {
    // The list shows the Vietnamese title first, so it carries the stamp that finds the row.
    await page.getByTestId('project-title-input').fill(`${title} (vi)`);
  }
  await page.getByTestId('project-summary-input').fill(`Summary ${text}`);
  await page.getByTestId('project-body-text').fill(`Body ${text}`);
}

test('create, save, publish per language, and keep a draft private', async ({ page, request }) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('sidebar-projects').click();
  await expect(page.getByTestId('projects-page')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByTestId('project-new').click();
  await expect(page.getByTestId('project-editor')).toBeVisible();

  // English first: the title gives the slug, which can still be changed until the first publish.
  await page.getByTestId('project-title-input').fill(title);
  await page.getByTestId('project-slug-input').fill(slug);
  await fillLanguage(page, 'en', 'english');
  await fillLanguage(page, 'vi', 'tiếng việt');
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByTestId('project-save').click();
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'clean');
  await expect(page).toHaveURL(/\/projects\/[0-9a-f-]{36}$/);

  // A draft is not on the public site, in either language.
  expect((await request.get(`${WEB_URL}/projects/${slug}`)).status()).toBe(404);
  expect((await request.get(`${WEB_URL}/vi/projects/${slug}`)).status()).toBe(404);

  // Publish English only: the Vietnamese page shows the notice, not the text.
  await page.getByTestId('project-publish').click();
  const dialog = page.getByTestId('publish-dialog');
  await expect(dialog).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await dialog.getByTestId('publish-lang-vi').uncheck();
  await dialog.getByTestId('publish-confirm').click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('editor-publication')).toBeVisible();

  const site = await page.context().newPage();
  await expect
    .poll(async () => (await request.get(`${WEB_URL}/projects/${slug}`)).status(), {
      timeout: 60_000,
      intervals: [1000, 2000, 5000],
    })
    .toBe(200);
  await site.goto(`${WEB_URL}/vi/projects/${slug}`);
  await expect(site.getByTestId('language-notice')).toBeVisible();
  await expect(site.getByTestId('notice-other-language')).toHaveAttribute(
    'href',
    `/projects/${slug}`,
  );
  await expect(site.getByText('Body tiếng việt')).toHaveCount(0);

  // Then the other language.
  await page.getByTestId('project-publish').click();
  await page.getByTestId('publish-confirm').click();
  await expect(page.getByTestId('publish-dialog')).toHaveCount(0);
  await expect
    .poll(
      async () => {
        await site.goto(`${WEB_URL}/vi/projects/${slug}`);
        return site.getByTestId('project-page').count();
      },
      { timeout: 60_000, intervals: [1000, 2000, 5000] },
    )
    .toBe(1);
  await site.close();

  expect(violations).toEqual([]);
});

test('a change from another tab is a conflict that keeps both texts', async ({ page, context }) => {
  await signInWithApp(page);
  await page.getByTestId('sidebar-projects').click();
  await row(page).getByTestId('project-title').click();
  await expect(page.getByTestId('project-editor')).toBeVisible();

  // The second tab saves a new title first.
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.getByTestId('project-editor')).toBeVisible();
  await other.getByTestId('project-title-input').fill(`${title} theirs`);
  await other.getByTestId('project-save').click();
  await expect(other.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');
  await other.close();

  await page.getByTestId('project-title-input').fill(`${title} mine`);
  await page.getByTestId('project-save').click();
  const conflict = page.getByTestId('conflict-dialog');
  await expect(conflict).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expect(conflict.getByTestId('conflict-mine').first()).toContainText(`${title} mine`);
  await expect(conflict.getByTestId('conflict-theirs').first()).toContainText(`${title} theirs`);

  // Loading the latest takes two clicks, and the text of the person stays available to copy first.
  await conflict.getByTestId('conflict-load').click();
  await conflict.getByTestId('conflict-load-confirm').click();
  await expect(conflict).toHaveCount(0);
  await expect(page.getByTestId('project-title-input')).toHaveValue(`${title} theirs`);

  // Put the name back for the next test.
  await page.getByTestId('project-title-input').fill(title);
  await page.getByTestId('project-save').click();
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');
});

test('a text that was not saved comes back from the copy kept in the browser', async ({ page }) => {
  await signInWithApp(page);
  await page.getByTestId('sidebar-projects').click();
  await row(page).getByTestId('project-title').click();
  await expect(page.getByTestId('project-editor')).toBeVisible();

  await page.getByTestId('project-tabs-en').click();
  await page.getByTestId('project-body-text').fill('Unsaved words that must come back');
  // The copy is written after a short pause; leaving the page flushes it.
  await page.waitForTimeout(1000);
  await page.goto(`${adminUrl}/projects`);
  await row(page).getByTestId('project-title').click();

  const banner = page.getByTestId('draft-banner');
  await expect(banner).toBeVisible();
  await banner.getByTestId('draft-restore').click();
  await page.getByTestId('project-tabs-en').click();
  await expect(page.getByTestId('project-body-text')).toHaveValue(
    'Unsaved words that must come back',
  );
  await expect(page.getByTestId('save-status')).not.toHaveAttribute('data-state', 'clean');

  // Saving clears the copy.
  await page.getByTestId('project-save').click();
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');
  await page.goto(`${adminUrl}/projects`);
  await row(page).getByTestId('project-title').click();
  await expect(page.getByTestId('project-editor')).toBeVisible();
  await expect(page.getByTestId('draft-banner')).toHaveCount(0);
});

test('trash: the project leaves the site, comes back, and is erased for good', async ({
  page,
  request,
}) => {
  await signInWithApp(page);
  await page.getByTestId('sidebar-projects').click();

  await row(page).getByTestId('project-menu-button').click();
  await page.getByTestId('project-menu-trash').click();
  await expect(page.getByRole('alertdialog', { name: 'Move to the trash?' })).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await page.getByTestId('trash-dialog-confirm').click();
  await expect(row(page)).toHaveCount(0);
  await expect
    .poll(async () => (await request.get(`${WEB_URL}/projects/${slug}`)).status(), {
      timeout: 60_000,
      intervals: [1000, 2000, 5000],
    })
    .toBe(404);

  await page.getByTestId('tab-trash').click();
  const trashed = page.getByTestId('trash-row').filter({ hasText: title });
  await expect(trashed).toBeVisible();
  await trashed.getByTestId('trash-restore').click();
  await page.getByTestId('tab-projects').click();
  await expect(row(page)).toBeVisible();

  // A restored project is back as it was; now trash it again and erase it, which asks for a second look.
  await row(page).getByTestId('project-menu-button').click();
  await page.getByTestId('project-menu-trash').click();
  await page.getByTestId('trash-dialog-confirm').click();
  await page.getByTestId('tab-trash').click();
  await page.getByTestId('trash-row').filter({ hasText: title }).getByTestId('trash-erase').click();
  const erase = page.getByRole('alertdialog', { name: 'Delete permanently?' });
  await expect(erase).toBeVisible();
  await erase.getByTestId('erase-dialog-cancel').click();
  await expect(page.getByTestId('trash-row').filter({ hasText: title })).toBeVisible();
  await page.getByTestId('trash-row').filter({ hasText: title }).getByTestId('trash-erase').click();
  await page.getByTestId('erase-dialog-confirm').click();
  await expect(page.getByTestId('trash-row').filter({ hasText: title })).toHaveCount(0);
});

test('narrow screen: the list and the editor fit and have no serious accessibility problem', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('menu-button').click();
  await page.getByTestId('drawer').getByTestId('sidebar-projects').click();
  await expect(page.getByTestId('projects-page')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);

  await page.getByTestId('project-new').click();
  await expect(page.getByTestId('project-editor')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});
