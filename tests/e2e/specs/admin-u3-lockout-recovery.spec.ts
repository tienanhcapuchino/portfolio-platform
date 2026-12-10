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

test('five wrong recovery codes lock the account, the second step ends at L3, and it works after the lock', async ({
  page,
}) => {
  await resetCounterWithFullLogin(page);
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await expect(page.getByTestId('two-factor-card')).toBeVisible();
  await page.getByTestId('two-factor-switch').click();

  // Made up codes of the right shape that no account has: the answer is the same as for a used code.
  for (let attempt = 1; attempt < WRONG_ATTEMPTS; attempt += 1) {
    await page.getByTestId('two-factor-code').fill('ZZZZZ-ZZZZZ');
    await page.getByTestId('two-factor-submit').click();
    await expect(page.getByTestId('two-factor-error')).toBeVisible();
    await expect(page.getByTestId('login-locked')).toHaveCount(0);
  }

  const lockedAt = Date.now();
  await page.getByTestId('two-factor-code').fill('ZZZZZ-ZZZZZ');
  await page.getByTestId('two-factor-submit').click();

  await expect(page.getByTestId('two-factor-card')).toHaveCount(0);
  await expectLockNotice(page, lockedAt);

  await expectRightLoginRefused(page, lockedAt);
  await waitForLockEndThenLogIn(page, lockedAt);
});
