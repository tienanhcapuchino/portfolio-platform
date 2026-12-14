import { expect, test, type Page } from '@playwright/test';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u2-admin-inbox: the messages of the contact form. The messages are the made up ones of `seed-sample`
// (scripts/e2e.ps1 loads them); a message a run deleted comes back with the next seeding. Runs at the end of
// the chain of the admin specs, as each sign in uses one code of the shared account.
test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

const rows = (page: Page) => page.getByTestId('message-row');

/**
 * The page of the list that is on screen. The address changes when a page is chosen, but the list is drawn a moment
 * later (seen on a slow runner: the rows of the old page stayed for about 30 ms after the address changed), so the address, "no message chosen" and the rows of the
 * old page are all still true for a while. Only the pager of the drawn list says which page the rows belong to.
 */
const listShowsPage = (page: Page, number: number) =>
  expect(page.getByTestId('page-status')).toHaveText(new RegExp(`^Page ${number}/`));

/** A message that holds text like HTML; seed-sample makes it. */
const htmlRow = (page: Page) => rows(page).filter({ hasText: 'Sample sender 01' });

/**
 * Newer messages (the spec of the contact page sends one each run, and the database is kept between
 * runs) can push the sample ones past the first page, so the pages are walked until the row shows.
 */
async function showHtmlRow(page: Page): Promise<void> {
  await expect(rows(page).first()).toBeVisible();
  for (let next = 2; (await htmlRow(page).count()) === 0 && next <= 50; next += 1) {
    await page.getByTestId('page-next').click();
    await expect(page).toHaveURL(new RegExp(`\\?page=${next}$`));
    await listShowsPage(page, next);
    await expect(rows(page).first()).toBeVisible();
  }
  await expect(htmlRow(page)).toBeVisible();
}

test('wide screen: read, mark unread, page and delete a message', async ({ page }) => {
  const violations = await watchPolicyViolations(page);
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('sidebar-messages').click();
  await expect(rows(page)).toHaveCount(20);
  await expect(page.getByTestId('detail-choose')).toBeVisible();

  await showHtmlRow(page);
  await htmlRow(page).click();
  const body = page.getByTestId('detail-body');
  await expect(body).toContainText('<img src=x onerror=alert(1)>');
  await expect(body.locator('img, b, a')).toHaveCount(0);
  await expect(htmlRow(page)).toHaveAttribute('aria-current', 'true');
  await expectNoSeriousAccessibilityViolations(page);

  // Opening marked it as read; it goes back to unread and counts in the badge again.
  const toggle = page.getByTestId('toggle-read');
  await expect(toggle).toHaveText('Mark as unread');
  await toggle.click();
  await expect(toggle).toHaveText('Mark as read');
  await expect(page.getByTestId('sidebar-messages').getByTestId('unread-badge')).toBeVisible();

  // Back to the first page, wherever the sample row was found.
  await page.getByTestId('sidebar-messages').click();
  await listShowsPage(page, 1);
  await expect(rows(page)).toHaveCount(20);
  await expect(page.getByTestId('page-prev')).toHaveCount(0);

  await page.getByTestId('page-next').click();
  await expect(page).toHaveURL(/\/messages\?page=2$/);
  await listShowsPage(page, 2);
  await expect(page.getByTestId('detail-choose')).toBeVisible();

  // The rows are those of page 2 (checked above); the row is fixed by its id, and the reload waits for the address to hold it.
  const id = await rows(page).last().getAttribute('data-message-id');
  await page.locator(`[data-message-id="${id}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/messages/${id}\\?page=2$`));
  await page.reload();
  await expect(page).toHaveURL(new RegExp(`/messages/${id}\\?page=2$`));

  await page.getByTestId('delete-message').click();
  const confirm = page.getByTestId('delete-dialog');
  await expect(confirm).toBeVisible();
  await expect(page.getByTestId('delete-cancel')).toBeFocused();
  await expectNoSeriousAccessibilityViolations(page);
  await page.keyboard.press('Escape');
  await expect(confirm).toHaveCount(0);

  await page.getByTestId('delete-message').click();
  await page.getByTestId('delete-confirm').click();
  await expect(page.getByTestId('toast')).toContainText('Deleted');
  await expect(page.locator(`[data-message-id="${id}"]`)).toHaveCount(0);
  await expect(page.getByTestId('detail-choose')).toBeVisible();

  expect(dialogs).toEqual([]);
  expect(violations).toEqual([]);
});

test('narrow screen: two steps, back to the row, nothing scrolls sideways', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('menu-button').click();
  await page.getByTestId('drawer').getByTestId('sidebar-messages').click();
  await expect(page.getByTestId('drawer')).toHaveCount(0);

  await showHtmlRow(page);
  await htmlRow(page).click();
  await expect(page.getByTestId('detail-body')).toBeVisible();
  await expect(page.getByTestId('message-list')).toHaveCount(0);
  await expect(page.getByTestId('detail-back')).toBeFocused();
  await expectNoSeriousAccessibilityViolations(page);

  await page.getByTestId('detail-back').click();
  await expect(htmlRow(page)).toBeFocused();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});
