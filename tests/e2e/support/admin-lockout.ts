import { expect, type Page } from '@playwright/test';
import { adminAccount, adminUrl } from './admin-account';
import { signInWithApp } from './admin-two-factor';
import { submitLogin } from './turnstile';

/**
 * The lockout of the test stack is one minute (AdminAuth__LockDuration in docker-compose.e2e.yml); the
 * production default is 60 minutes. Five wrong answers in a row lock the account (BR20.1).
 */
export const LOCK_SECONDS = 60;
export const WRONG_ATTEMPTS = 5;

/** A full sign in and a sign out: the counter of wrong answers is back to 0 when the spec starts (BR20.5). */
export async function resetCounterWithFullLogin(page: Page): Promise<void> {
  await signInWithApp(page);
  await page.getByTestId('account-menu-button').click();
  await page.getByTestId('logout-button').click();
  await expect(page.getByTestId('login-form')).toBeVisible();
}

/** HH:mm in the browser, as L3 shows it, for an instant (the container of the browser and of the test share the zone). */
function clock(instant: number): string {
  return new Date(instant).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * L3: the lock notice is on the login card with the time the lock ends, about one lock duration after
 * `lockedAt` (the time is the moment of the answer plus Retry-After, so a second either way is allowed).
 */
export async function expectLockNotice(page: Page, lockedAt: number): Promise<void> {
  const notice = page.getByTestId('login-locked');
  await expect(notice).toBeVisible();
  await expect(notice).toHaveAttribute('role', 'alert');
  const candidates = new Set<string>();
  for (let offset = -3; offset <= 8; offset += 1) {
    candidates.add(clock(lockedAt + (LOCK_SECONDS + offset) * 1000));
  }
  const text = (await notice.innerText()).trim();
  const shown = /(\d{2}:\d{2})/.exec(text)?.[1];
  expect(shown, `the notice "${text}" has no HH:mm`).toBeDefined();
  expect([...candidates]).toContain(shown);
  // The login form stays and can be sent again.
  await expect(page.getByTestId('login-form')).toBeVisible();
}

/** A right password and a right code are refused while the lock is on: L3 again, no session (BR20.4). */
export async function expectRightLoginRefused(page: Page, lockedAt: number): Promise<void> {
  await page.getByTestId('login-email').fill(adminAccount.email);
  await page.getByTestId('login-password').fill(adminAccount.password);
  await submitLogin(page);
  await expectLockNotice(page, lockedAt);
  await expect(page.getByTestId('two-factor-card')).toHaveCount(0);
  await expect(page.getByTestId('admin-shell')).toHaveCount(0);
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_session')).toBeUndefined();
  expect(cookies.find((cookie) => cookie.name === 'pf_pending')).toBeUndefined();
}

/** The lock of the test stack ends by itself; then one right login works and the counter starts over. */
export async function waitForLockEndThenLogIn(page: Page, lockedAt: number): Promise<void> {
  const wait = lockedAt + (LOCK_SECONDS + 3) * 1000 - Date.now();
  if (wait > 0) {
    await page.waitForTimeout(wait);
  }
  await page.goto(`${adminUrl}/`);
  await signInWithApp(page);
}
