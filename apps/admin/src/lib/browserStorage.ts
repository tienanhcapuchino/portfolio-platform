/**
 * The only two places the admin writes in the browser (NFR1.35). Every call is wrapped in try/catch and answers
 * null when the storage cannot be used (private mode, blocked, full); only the exact format is accepted.
 */

/** `sessionStorage` key: the `expiresAt` (ISO text) of the session whose recovery reminder was closed (BR28.3). */
export const RECOVERY_DISMISSED_KEY = 'admin-recovery-notice-dismissed';

/** `localStorage` key: `light` or `dark`, the choice of the owner (BR29.1). */
export const THEME_KEY = 'admin-theme';

export type ThemeChoice = 'light' | 'dark';

/** 2026-12-10T08:00:00.000Z or with an offset: what `Date#toISOString` and the API produce. */
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,7})?(Z|[+-]\d{2}:\d{2})$/;

function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string): boolean {
  try {
    storage().setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function remove(storage: () => Storage, key: string): void {
  try {
    storage().removeItem(key);
  } catch {
    // Nothing to do: there is no storage to clear.
  }
}

/** The `expiresAt` of the session whose reminder was closed, or null (none, wrong format, storage not usable). */
export function readRecoveryDismissal(): string | null {
  const value = read(() => window.sessionStorage, RECOVERY_DISMISSED_KEY);
  return value !== null && ISO_PATTERN.test(value) ? value : null;
}

export function writeRecoveryDismissal(expiresAt: string): boolean {
  return (
    ISO_PATTERN.test(expiresAt) &&
    write(() => window.sessionStorage, RECOVERY_DISMISSED_KEY, expiresAt)
  );
}

export function clearRecoveryDismissal(): void {
  remove(() => window.sessionStorage, RECOVERY_DISMISSED_KEY);
}

/** `light` or `dark`; any other stored text is ignored (BR29.1). */
export function readTheme(): ThemeChoice | null {
  const value = read(() => window.localStorage, THEME_KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

export function writeTheme(theme: ThemeChoice): boolean {
  return write(() => window.localStorage, THEME_KEY, theme);
}
