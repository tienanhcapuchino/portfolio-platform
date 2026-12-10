import { expect, type Page } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { adminAccount, adminUrl } from './admin-account';
import { decodeBase32, stepAt, totpForStep } from './totp';
import { submitLogin } from './turnstile';

/**
 * What the setup spec learned about the test account: the manual key and the recovery codes it was
 * shown, and the last time step a code was used (the api accepts each step once). The file lives in
 * the temporary folder of the throw-away test container; the account itself is made by scripts/e2e.ps1
 * and its second factor is reset on every run. Nothing here is committed or real.
 */
const stateFile =
  process.env.E2E_ADMIN_STATE ?? join(tmpdir(), 'portfolio-e2e-admin-two-factor.json');

interface State {
  manualKey: string;
  recoveryCodes: string[];
  lastStep: number;
  usedRecoveryCodes: number;
}

export function readState(): State {
  if (!existsSync(stateFile)) throw new Error('the setup spec has not run yet (no admin state)');
  return JSON.parse(readFileSync(stateFile, 'utf8')) as State;
}

export function writeState(state: State): void {
  writeFileSync(stateFile, JSON.stringify(state), { mode: 0o600 });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A code the api has not seen: the smallest step after the last used one that is inside the window the
 * api accepts (one step either way). When none is left the next step has to begin first.
 */
export async function nextAppCode(): Promise<string> {
  const state = readState();
  const key = decodeBase32(state.manualKey);
  for (;;) {
    const now = stepAt(Date.now());
    const step = Math.max(state.lastStep + 1, now - 1);
    if (step <= now + 1) {
      writeState({ ...state, lastStep: step });
      return totpForStep(key, step);
    }
    await sleep(1000);
  }
}

export function takeRecoveryCode(): string {
  const state = readState();
  const code = state.recoveryCodes[state.usedRecoveryCodes];
  if (!code) throw new Error('no recovery code left');
  writeState({ ...state, usedRecoveryCodes: state.usedRecoveryCodes + 1 });
  return code;
}

export async function signInWithPassword(
  page: Page,
  password: string = adminAccount.password,
): Promise<void> {
  await page.getByTestId('login-email').fill(adminAccount.email);
  await page.getByTestId('login-password').fill(password);
  await submitLogin(page);
}

/** Password, then an app code: ends on the admin shell. */
export async function signInWithApp(page: Page): Promise<void> {
  await page.goto(`${adminUrl}/`);
  await signInWithPassword(page);
  await expect(page.getByTestId('two-factor-card')).toBeVisible();
  await page.getByTestId('two-factor-code').fill(await nextAppCode());
  await page.getByTestId('two-factor-submit').click();
  await expect(page.getByTestId('admin-shell')).toBeVisible();
}
