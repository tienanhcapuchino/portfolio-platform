import { expect, test } from '@playwright/test';
import { adminAccount, adminUrl } from '../support/admin-account';
import { watchPolicyViolations } from '../support/page-checks';

// u4-admin-shell: the bot check of the login. The test stack uses Cloudflare's published test site key, so the
// widget solves itself and the page needs the network to challenges.cloudflare.com (scripts/e2e.ps1 checks it).
test.setTimeout(120_000);

test('the widget gives a token, the button opens, and the CSP lets Cloudflare in without a violation', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  await page.goto(`${adminUrl}/`);

  await expect(page.getByTestId('turnstile')).toBeVisible();
  await expect(page.getByTestId('login-submit')).toBeEnabled({ timeout: 60_000 });
  expect(violations).toEqual([]);
});

test('a wrong password with a valid token shows the usual message, and the button is locked again until a new token', async ({
  page,
}) => {
  await page.goto(`${adminUrl}/`);
  await page.getByTestId('login-email').fill(adminAccount.email);
  await page.getByTestId('login-password').fill('not-the-password-123');
  await page.getByTestId('login-submit').click();

  await expect(page.getByTestId('login-error')).toBeVisible();
  // The token is single use: the widget starts again and the button opens when it has a new one.
  await expect(page.getByTestId('login-submit')).toBeEnabled({ timeout: 60_000 });
});

test('a login the api refuses for the bot check shows its own message and sets no cookie', async ({
  page,
}) => {
  await page.route('**/api/admin/auth/login', (route) =>
    route.fulfill({
      status: 403,
      contentType: 'application/json',
      body: JSON.stringify({ code: 'turnstile_failed' }),
    }),
  );
  await page.goto(`${adminUrl}/`);
  await page.getByTestId('login-email').fill(adminAccount.email);
  await page.getByTestId('login-password').fill(adminAccount.password);
  await page.getByTestId('login-submit').click();

  await expect(page.getByTestId('login-error')).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_session')).toBeUndefined();
  expect(cookies.find((cookie) => cookie.name === 'pf_pending')).toBeUndefined();
});

test('the api itself refuses a login without a token (422)', async ({ request }) => {
  const headers = { 'x-portfolio-admin': '1', origin: adminUrl };
  const noToken = await request.post(`${adminUrl}/api/admin/auth/login`, {
    headers,
    data: { email: adminAccount.email, password: adminAccount.password },
  });
  expect(noToken.status()).toBe(422);
});
