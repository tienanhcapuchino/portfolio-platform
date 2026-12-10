import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { adminUrl } from '../support/admin-account';
import {
  nextAppCode,
  signInWithApp,
  signInWithPassword,
  takeRecoveryCode,
} from '../support/admin-two-factor';

// One account, and the api accepts each code once: these tests run one after the other.
test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the second step has no accessibility or policy violations, ${colorScheme}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme });
    const page = await context.newPage();
    const violations = await watchPolicyViolations(page);
    await page.goto(`${adminUrl}/`);
    await signInWithPassword(page);

    await expect(page.getByTestId('two-factor-card')).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
    await expectNoHorizontalOverflow(page);
    expect(violations).toEqual([]);
    await context.close();
  });
}

test('password and an app code open the session; the cookies have the agreed flags', async ({
  page,
}) => {
  await signInWithApp(page);

  const cookies = await page.context().cookies();
  const session = cookies.find((cookie) => cookie.name === 'pf_session');
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Strict');
  expect(cookies.find((cookie) => cookie.name === 'pf_pending')).toBeUndefined();
  expect(await page.evaluate(() => document.cookie)).not.toContain('pf_');
});

test('a wrong code gives one message and no session', async ({ page }) => {
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await expect(page.getByTestId('two-factor-card')).toBeVisible();

  await page.getByTestId('two-factor-code').fill('000000');
  await page.getByTestId('two-factor-submit').click();

  await expect(page.getByTestId('two-factor-error')).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_session')).toBeUndefined();
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});

test('a recovery code opens the session once and is refused the second time', async ({ page }) => {
  const code = takeRecoveryCode();
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await page.getByTestId('two-factor-switch').click();
  await page.getByTestId('two-factor-code').fill(code);
  await page.getByTestId('two-factor-submit').click();
  await expect(page.getByTestId('admin-shell')).toBeVisible();

  await page.getByTestId('account-menu-button').click();
  await page.getByTestId('logout-button').click();
  await expect(page.getByTestId('login-form')).toBeVisible();

  await signInWithPassword(page);
  await page.getByTestId('two-factor-switch').click();
  await page.getByTestId('two-factor-code').fill(code);
  await page.getByTestId('two-factor-submit').click();

  await expect(page.getByTestId('two-factor-error')).toBeVisible();
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});

test('an expired ticket sends the visitor back to the password step with a notice', async ({
  page,
  context,
}) => {
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await expect(page.getByTestId('two-factor-card')).toBeVisible();
  await context.clearCookies({ name: 'pf_pending' });

  await page.getByTestId('two-factor-code').fill(await nextAppCode());
  await page.getByTestId('two-factor-submit').click();

  await expect(page.getByTestId('login-form')).toBeVisible();
  await expect(page.getByTestId('login-expired')).toBeVisible();
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});
