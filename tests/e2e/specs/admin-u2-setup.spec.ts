import { expect, test } from '@playwright/test';
import {
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { adminUrl } from '../support/admin-account';
import { signInWithPassword, writeState } from '../support/admin-two-factor';
import { decodeBase32, stepAt, totpForStep } from '../support/totp';

// Runs first (the other admin projects depend on it): the account of the test stack has no second
// factor yet, so the first sign in has to set one up, through the page, as the owner would.
test('the first sign in sets up the second factor and ends signed in', async ({ page }) => {
  test.setTimeout(120_000);
  const violations = await watchPolicyViolations(page);
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);

  await expect(page.getByTestId('setup-card')).toBeVisible();
  await expect(page.getByTestId('setup-step-key')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  const manualKey = (await page.getByTestId('setup-secret').innerText()).replace(/\s/g, '');
  expect(manualKey).toMatch(/^[A-Z2-7]{32}$/);

  await page.getByTestId('setup-next').click();
  const step = stepAt(Date.now());
  await page.getByTestId('setup-code').fill(totpForStep(decodeBase32(manualKey), step));
  await page.getByTestId('setup-confirm').click();

  await expect(page.getByTestId('setup-step-codes')).toBeVisible();
  const recoveryCodes = (await page.getByTestId('setup-codes').locator('li').allInnerTexts()).map(
    (text) => text.trim(),
  );
  expect(recoveryCodes).toHaveLength(10);
  expect(new Set(recoveryCodes).size).toBe(10);
  await expect(page.getByTestId('setup-complete')).toBeDisabled();
  await page.getByTestId('setup-acknowledge').check();
  await page.getByTestId('setup-complete').click();

  await expect(page.getByTestId('admin-shell')).toBeVisible();
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === 'pf_session')?.httpOnly).toBe(true);
  expect(cookies.find((cookie) => cookie.name === 'pf_pending')).toBeUndefined();
  expect(violations).toEqual([]);

  writeState({ manualKey, recoveryCodes, lastStep: step, usedRecoveryCodes: 0 });
});
