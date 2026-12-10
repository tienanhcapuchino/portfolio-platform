import { expect, test } from '@playwright/test';
import { adminAccount, adminUrl } from '../support/admin-account';
import { signInWithPassword } from '../support/admin-two-factor';
import {
  WRONG_ATTEMPTS,
  expectLockNotice,
  expectRightLoginRefused,
  resetCounterWithFullLogin,
  waitForLockEndThenLogIn,
} from '../support/admin-lockout';

// One account, one lock at a time: the steps run in order and take the minute the lock lasts.
test.describe.configure({ mode: 'serial' });
test.setTimeout(180_000);

test('five wrong passwords lock the account, L3 shows the unlock time, a right login is refused, and it works after the lock', async ({
  page,
}) => {
  await resetCounterWithFullLogin(page);
  await page.goto(`${adminUrl}/`);

  for (let attempt = 1; attempt < WRONG_ATTEMPTS; attempt += 1) {
    await signInWithPassword(page, `wrong-password-${attempt}`);
    await expect(page.getByTestId('login-error')).toBeVisible();
    await expect(page.getByTestId('login-locked')).toHaveCount(0);
  }

  const lockedAt = Date.now();
  await signInWithPassword(page, 'wrong-password-last');
  await expectLockNotice(page, lockedAt);
  await expect(page.getByTestId('login-error')).toHaveCount(0);

  await expectRightLoginRefused(page, lockedAt);

  // The notice does not survive a reload (it is calculated again at the next 423), and the lock does.
  await page.reload();
  await expect(page.getByTestId('login-locked')).toHaveCount(0);
  await signInWithPassword(page, adminAccount.password);
  await expectLockNotice(page, lockedAt);

  await waitForLockEndThenLogIn(page, lockedAt);
});
