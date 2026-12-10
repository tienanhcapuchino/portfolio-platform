import { expect, test } from '@playwright/test';
import { signInWithApp } from '../support/admin-two-factor';

// u4-admin-shell: a session that ended behind the page's back is noticed when the tab is used again.
test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

test('after the session cookie is removed, coming back to the tab leads to the login form', async ({
  page,
  context,
}) => {
  await signInWithApp(page);
  await expect(page.getByTestId('admin-shell')).toBeVisible();

  await context.clearCookies();
  // The page rechecks the session when the tab becomes visible again (at most once every 30 seconds).
  await page.waitForTimeout(31_000);
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('focus'));
  });

  await expect(page.getByTestId('login-form')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});
