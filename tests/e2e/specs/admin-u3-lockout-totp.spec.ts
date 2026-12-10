import { expect, test } from '@playwright/test';
import { adminUrl } from '../support/admin-account';
import { signInWithPassword } from '../support/admin-two-factor';
import {
  WRONG_ATTEMPTS,
  expectLockNotice,
  expectRightLoginRefused,
  resetCounterWithFullLogin,
  waitForLockEndThenLogIn,
} from '../support/admin-lockout';

test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

test('five wrong app codes lock the account, the second step ends at L3, and it works after the lock', async ({
  page,
}) => {
  await resetCounterWithFullLogin(page);
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await expect(page.getByTestId('two-factor-card')).toBeVisible();

  for (let attempt = 1; attempt < WRONG_ATTEMPTS; attempt += 1) {
    await page.getByTestId('two-factor-code').fill('000000');
    await page.getByTestId('two-factor-submit').click();
    await expect(page.getByTestId('two-factor-error')).toBeVisible();
    await expect(page.getByTestId('login-locked')).toHaveCount(0);
  }

  const lockedAt = Date.now();
  await page.getByTestId('two-factor-code').fill('000000');
  await page.getByTestId('two-factor-submit').click();

  // 423 at the second step: L2 is gone, L1 shows the notice, and the ticket cookie was cleared (BR24.2).
  await expect(page.getByTestId('two-factor-card')).toHaveCount(0);
  await expectLockNotice(page, lockedAt);
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_pending')).toBeUndefined();

  await expectRightLoginRefused(page, lockedAt);
  await waitForLockEndThenLogIn(page, lockedAt);
});
