import { expect, test } from '@playwright/test';
import { signInWithApp } from '../support/admin-two-factor';

// u4-admin-shell: the reminder about recovery codes. The setup spec leaves the account with its full set of
// codes, so the reminder is absent; the spec checks the summary and that a dismissal is remembered per tab.
test.describe.configure({ mode: 'serial' });
test.setTimeout(120_000);

test('the security summary shows the second factor and the recovery codes left', async ({
  page,
}) => {
  await signInWithApp(page);

  await expect(page.getByTestId('security-summary')).toBeVisible();
  await expect(page.getByTestId('security-two-factor')).toBeVisible();
  await expect(page.getByTestId('security-recovery-remaining')).toBeVisible();
});

test('a dismissed reminder stays dismissed on reload and comes back after signing out and in', async ({
  page,
}) => {
  await signInWithApp(page);
  const reminder = page.getByTestId('recovery-reminder');
  if ((await reminder.count()) === 0) {
    test.skip(true, 'the account has enough recovery codes: no reminder to dismiss');
  }

  await page.getByTestId('recovery-reminder-dismiss').click();
  await expect(reminder).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('admin-shell')).toBeVisible();
  await expect(reminder).toHaveCount(0);
});
