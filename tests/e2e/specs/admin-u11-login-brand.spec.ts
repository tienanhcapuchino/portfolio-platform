import { expect, test, type Page } from '@playwright/test';
import { adminAccount, adminUrl } from '../support/admin-account';
import { nextAppCode, signInWithPassword } from '../support/admin-two-factor';
import {
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { ownerYear } from '../support/owner-year';
import { solidPng } from '../support/png';

// u11-site-branding, the sign in page: the logo, the theme and the copyright of the site above and below the form, the
// defaults when the look cannot be read, and a sign in that is never held back by it. The answer of
// `GET /api/public/branding` is made up here with `page.route`, so the spec changes no saved settings (the real saved
// look on this page is checked by admin-u11-branding.spec.ts). Runs in the chain of the admin specs (one sign in uses
// one code).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const year = ownerYear();
const siteName = 'E2E Login Brand';
const LOGO_PATH = '/api/public/media/e2e-login-logo.png';
const BRANDING_URL = /\/api\/public\/branding(\?|$)/;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The look the page is told about: a theme of the admin, a logo of 200 x 60 and a copyright with both placeholders. */
const madeUp = {
  siteName,
  copyrightText: '© {year} {name} · sign in',
  logoDisplayMode: 'besideName',
  favicon: null,
  public: { theme: 'workshop', logo: null },
  admin: {
    theme: 'blueprint',
    logo: { light: { path: LOGO_PATH, width: 200, height: 60, alt: null }, dark: null },
  },
};

async function answerWith(page: Page, answer: 'made-up' | 'abort' | 'error' | 'html' | 'slow') {
  await page.route(BRANDING_URL, async (route) => {
    if (answer === 'abort') {
      await route.abort();
    } else if (answer === 'error') {
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{}' });
    } else if (answer === 'html') {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<html><body>a page of a proxy</body></html>',
      });
    } else if (answer === 'slow') {
      // Later than the wait of the page (1.5 s): the page has given up by then, so the answer finds no one.
      await sleep(3000);
      await route.fulfill({ status: 200, json: madeUp }).catch(() => undefined);
    } else {
      await route.fulfill({ status: 200, json: madeUp });
    }
  });
  await page.route(`**${LOGO_PATH}`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'image/png',
      body: solidPng(200, 60, [30, 90, 160]),
    }),
  );
}

/** The second step and the shell, after the password: the same as `signInWithApp`, which starts with a page of its own. */
async function finishSignIn(page: Page): Promise<void> {
  await expect(page.getByTestId('two-factor-card')).toBeVisible();
  await page.getByTestId('two-factor-code').fill(await nextAppCode());
  await page.getByTestId('two-factor-submit').click();
  await expect(page.getByTestId('admin-shell')).toBeVisible();
}

test('the page shows the logo, the theme and the copyright of the site, works with the keyboard, and signs in', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await answerWith(page, 'made-up');
  await page.goto(`${adminUrl}/`);

  await expect(page.getByTestId('login-form')).toBeVisible();
  const logo = page.getByTestId('login-brand-logo');
  await expect(logo).toBeVisible();
  // The logo stands in for the name, so its text is the name; its size is the real one (no jump when it arrives).
  await expect(logo).toHaveAttribute('alt', siteName);
  await expect(logo).toHaveAttribute('width', '200');
  await expect(logo).toHaveAttribute('height', '60');
  await expect(page.getByTestId('login-copyright')).toHaveText(`© ${year} ${siteName} · sign in`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'blueprint');
  await expectNoSeriousAccessibilityViolations(page);

  // Only the keyboard: the email, Tab to the password, Enter once the bot check has let the button go.
  await page.getByTestId('login-email').focus();
  await page.keyboard.type(adminAccount.email);
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('login-password')).toBeFocused();
  await page.keyboard.type(adminAccount.password);
  await expect(page.getByTestId('login-submit')).toBeEnabled({ timeout: 60_000 });
  await page.keyboard.press('Enter');
  await finishSignIn(page);

  // The same look reaches the sidebar of the admin.
  await expect(page.getByTestId('sidebar-brand-logo')).toHaveAttribute('alt', siteName);
  await expect(page.getByTestId('sidebar-copyright')).toHaveText(`© ${year} ${siteName} · sign in`);
  expect(violations).toEqual([]);
});

for (const answer of ['abort', 'error', 'html', 'slow'] as const) {
  test(`when the look cannot be read (${answer}) the page shows the defaults at once and sign in is not blocked`, async ({
    page,
  }) => {
    const violations = await watchPolicyViolations(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await answerWith(page, answer);
    await page.goto(`${adminUrl}/`);

    // The form is there at once: it never waits for the look (a slow answer comes after 3 s, the wait is 1.5 s).
    await expect(page.getByTestId('login-form')).toBeVisible({
      timeout: answer === 'slow' ? 1400 : 5000,
    });
    // Past the wait of the page (1.5 s) there is still no logo, name or copyright, and the default theme stays.
    await sleep(answer === 'slow' ? 2500 : 500);
    await expect(page.getByTestId('login-brand')).toHaveCount(0);
    await expect(page.getByTestId('login-copyright')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'workshop');
    await expectNoSeriousAccessibilityViolations(page);

    // The first and the last of them also sign in all the way.
    if (answer === 'abort' || answer === 'slow') {
      await signInWithPassword(page);
      await finishSignIn(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'workshop');
      await expect(page.getByTestId('sidebar-brand-logo')).toHaveCount(0);
    } else {
      // The button is only held by the bot check of the page, never by the look.
      await expect(page.getByTestId('login-submit')).toBeEnabled({ timeout: 60_000 });
    }
    expect(violations).toEqual([]);
  });
}
