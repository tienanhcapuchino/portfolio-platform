import { expect, test, type Page } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { adminAccount, adminUrl } from '../support/admin-account';
import { signInWithApp } from '../support/admin-two-factor';
import { submitLogin } from '../support/turnstile';

// Since u2-two-factor the password alone never opens a session: the tests that need the shell go on to the
// second step with signInWithApp. They run after the setup spec and one after the other (each code once).
test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

async function signIn(page: Page, email: string, password: string): Promise<void> {
  await page.getByTestId('login-email').fill(email);
  await page.getByTestId('login-password').fill(password);
  await submitLogin(page);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`admin login, ${colorScheme}`, () => {
    test.use({ colorScheme });

    test('shows the login form without accessibility or policy violations', async ({ page }) => {
      const violations = await watchPolicyViolations(page);

      await page.goto(`${adminUrl}/`);

      await expect(page.getByTestId('login-form')).toBeVisible();
      await expectNoSeriousAccessibilityViolations(page);
      await expectNoHorizontalOverflow(page);
      expect(violations).toEqual([]);
    });
  });
}

test('a visitor without a session is sent to the login form', async ({ page }) => {
  await page.goto(`${adminUrl}/`);

  await expect(page.getByTestId('login-form')).toBeVisible();
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});

test('signs in, reaches the home page, keeps the session on reload and signs out', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  await signInWithApp(page);

  await expect(page.getByTestId('admin-shell')).toBeVisible();
  await expect(page.getByTestId('home-greeting')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);

  // The session cookie is HttpOnly: a script of the page cannot read it.
  expect(await page.evaluate(() => document.cookie)).not.toContain('pf_session');
  const cookies = await page.context().cookies();
  const session = cookies.find((cookie) => cookie.name === 'pf_session');
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe('Strict');

  await page.reload();
  await expect(page.getByTestId('admin-shell')).toBeVisible();

  await page.getByTestId('account-menu-button').click();
  await page.getByTestId('logout-button').click();
  await expect(page.getByTestId('login-form')).toBeVisible();

  // After signing out the old cookie no longer opens the shell.
  await page.reload();
  await expect(page.getByTestId('login-form')).toBeVisible();
  expect(violations).toEqual([]);
});

test('a wrong password and an unknown email give the same message and no session', async ({
  page,
}) => {
  await page.goto(`${adminUrl}/`);

  await signIn(page, adminAccount.email, 'not-the-password-123');
  await expect(page.getByTestId('login-error')).toBeVisible();
  const wrongPassword = await page.getByTestId('login-error').innerText();

  await signIn(page, 'nobody@example.test', 'not-the-password-123');
  await expect(page.getByTestId('login-error')).toBeVisible();
  expect(await page.getByTestId('login-error').innerText()).toBe(wrongPassword);

  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_session')).toBeUndefined();
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
});

test('the form refuses empty fields before asking the api', async ({ page }) => {
  await page.goto(`${adminUrl}/`);
  let asked = false;
  page.on('request', (request) => {
    if (request.url().endsWith('/api/admin/auth/login')) asked = true;
  });

  await signIn(page, '', '');

  await expect(page.getByTestId('login-email-error')).toBeVisible();
  await expect(page.getByTestId('login-password-error')).toBeVisible();
  expect(asked).toBe(false);
});

test('the language switch changes the labels and is remembered', async ({ page }) => {
  await signInWithApp(page);

  await page.getByTestId('lang-en').click();
  const english = await page.getByTestId('home-greeting').innerText();
  await page.getByTestId('lang-vi').click();
  const vietnamese = await page.getByTestId('home-greeting').innerText();
  expect(vietnamese).not.toBe(english);

  await page.reload();
  await expect(page.getByTestId('home-greeting')).toHaveText(vietnamese);
});
