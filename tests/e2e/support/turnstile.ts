import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * L1 keeps the "Tiếp tục" button disabled until the Turnstile widget hands over a token, and each
 * answer of `login` (right or wrong) resets the widget, so the next click needs a fresh token (BR32.4).
 * The E2E stack uses Cloudflare's published always-pass test keys: the token arrives in a moment, but
 * it does need the network (`siteverify` is the real one).
 */
export async function submitLogin(page: Page): Promise<void> {
  const submit = page.getByTestId('login-submit');
  await expect(submit).toBeEnabled({ timeout: 60_000 });
  await submit.click();
}
