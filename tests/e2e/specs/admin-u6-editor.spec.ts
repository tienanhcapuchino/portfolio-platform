import { expect, test } from '@playwright/test';
import { adminUrl } from '../support/admin-account';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u6-admin-content: the Markdown editor. The preview is drawn by the api and shown in a frame that cannot run a
// script; a component that is not on the list is marked in the text and the field says where; an image of the
// library goes in as a figure. The page is only opened here (a new project, never saved), so nothing is left behind
// except the image that is uploaded and deleted again. Runs in the chain of the admin specs (one sign in uses one code).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const imageName = `e2e-editor-${Date.now()}.png`;

test('preview, a component that is not allowed, and an image of the library', async ({ page }) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  // An image for the picker: the library of the media Unit.
  await page.getByTestId('sidebar-media').click();
  await page
    .getByTestId('media-file-input')
    .setInputFiles([{ name: imageName, mimeType: 'image/png', buffer: PNG_1X1 }]);
  await expect(page.getByTestId('media-queue-item').filter({ hasText: imageName })).toHaveAttribute(
    'data-status',
    'done',
  );

  await page.goto(`${adminUrl}/projects/new`);
  await expect(page.getByTestId('project-editor')).toBeVisible();
  await page.getByTestId('project-tabs-en').click();

  const body = page.getByTestId('project-body-text');
  await body.fill('# Heading\n\nSome **bold** text and `code`.');
  if (await page.getByTestId('project-body-mode-preview').isVisible()) {
    await page.getByTestId('project-body-mode-preview').click();
  }

  // The preview is a frame without `allow-same-origin` and without `allow-scripts`, so nothing in it can run.
  const frameElement = page.getByTestId('preview-frame');
  await expect(frameElement).toBeVisible({ timeout: 15_000 });
  const sandbox = await frameElement.getAttribute('sandbox');
  expect(sandbox).toBe('');
  const frame = page.frameLocator('[data-testid="preview-frame"]');
  await expect(frame.locator('strong')).toHaveText('bold', { timeout: 15_000 });
  await expect(frame.locator('h1, h2').first()).toContainText('Heading');

  // A script in the text is shown as text, and nothing runs.
  if (await page.getByTestId('project-body-mode-write').isVisible()) {
    await page.getByTestId('project-body-mode-write').click();
  }
  await body.fill('<script>window.top.__owned = 1</script>\n\nSafe.');
  if (await page.getByTestId('project-body-mode-preview').isVisible()) {
    await page.getByTestId('project-body-mode-preview').click();
  }
  await expect(frame.locator('script')).toHaveCount(0, { timeout: 15_000 });
  expect(await page.evaluate(() => (window as unknown as { __owned?: number }).__owned)).toBe(
    undefined,
  );

  // A component that is not on the list: the field marks it and says which line.
  if (await page.getByTestId('project-body-mode-write').isVisible()) {
    await page.getByTestId('project-body-mode-write').click();
  }
  await body.fill('Intro\n\n:::danger\nBoom\n:::\n');
  const issue = page.getByTestId('project-body-issue').first();
  await expect(issue).toBeVisible({ timeout: 15_000 });
  await expect(issue).toContainText('danger');
  await page.getByTestId('project-body-issue-go').first().click();
  await expect(body).toBeFocused();

  // The three components and the image are put in from the menu and the picker.
  await body.fill('');
  await page.getByTestId('project-body-insert-component').click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.getByTestId('project-body-component-note').click();
  await expect(body).toHaveValue(/:::note/);

  await page.getByTestId('project-body-insert-image').click();
  const picker = page.getByRole('dialog', { name: 'Choose an image from the library' });
  await expect(picker).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await picker.getByTestId('picker-item').first().click();
  await expect(body).toHaveValue(/\/media\/[0-9a-f-]{36}/);
  await expect(picker).toHaveCount(0);
  // After a pick the cursor goes to the end of what was put in, so the owner can keep writing; closing with
  // Escape gives the focus back to the button (checked in the last test).
  await expect(body).toBeFocused();

  await expectNoSeriousAccessibilityViolations(page);

  // Clean up the image.
  await page.getByTestId('sidebar-media').click();
  const card = page.getByTestId('media-card').filter({ hasText: imageName });
  await card.getByTestId('media-card-menu').click();
  await page.getByTestId('media-action-delete').click();
  await page.getByTestId('media-delete-confirm').click();
  await expect(card).toHaveCount(0);

  expect(violations).toEqual([]);
});

test('the editor keeps the keyboard: tabs, dialogs and the menu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);
  await page.goto(`${adminUrl}/projects/new`);
  await expect(page.getByTestId('project-editor')).toBeVisible();

  // The language tabs move with the arrow keys.
  await page.getByTestId('project-tabs-en').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('project-tabs-vi')).toHaveAttribute('aria-selected', 'true');

  // The component menu closes with Escape and gives the focus back.
  await page.getByTestId('project-body-insert-component').click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(page.getByTestId('project-body-insert-component')).toBeFocused();

  // The picker closes with Escape too, and the focus goes back to the button that opened it.
  await page.getByTestId('project-body-insert-image').click();
  await expect(
    page.getByRole('dialog', { name: 'Choose an image from the library' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('project-body-insert-image')).toBeFocused();
});
