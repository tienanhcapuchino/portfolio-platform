import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { signInWithApp } from '../support/admin-two-factor';
import { adminUrl } from '../support/admin-account';

// u4-admin-shell: the shell (sidebar on wide screens, drawer on narrow ones), the theme and the toast.
// Runs after the setup spec; each sign in uses one code, so the tests go one after the other.
test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

test('wide screen: the sidebar is shown, the drawer is not, and the page has no serious violation', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await expect(page.getByTestId('sidebar')).toBeVisible();
  await expect(page.getByTestId('menu-button')).toHaveCount(0);
  await expectNoSeriousAccessibilityViolations(page);
  expect(violations).toEqual([]);
});

test('narrow screen: the menu button opens the drawer and closing returns the focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('menu-button').click();
  await expect(page.getByTestId('drawer')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('drawer')).toHaveCount(0);
  await expect(page.getByTestId('menu-button')).toBeFocused();
  await expectNoHorizontalOverflow(page);
});

test('the theme toggle switches the class on the page and is remembered after a reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  const html = page.locator('html');
  const before = (await html.getAttribute('class')) ?? '';
  await page.getByTestId('theme-toggle').click();
  const after = (await html.getAttribute('class')) ?? '';
  expect(after).not.toBe(before);

  await page.reload();
  await expect(page.getByTestId('admin-shell')).toBeVisible();
  expect((await html.getAttribute('class')) ?? '').toBe(after);
});

test('signing out shows a toast on the login form, not a fixed notice', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await page.getByTestId('account-menu-button').click();
  await page.getByTestId('logout-button').click();

  await expect(page.getByTestId('login-form')).toBeVisible();
  await expect(page.getByTestId('toast')).toBeVisible();
  await page.goto(`${adminUrl}/`);
  await expect(page.getByTestId('toast')).toHaveCount(0);
});
