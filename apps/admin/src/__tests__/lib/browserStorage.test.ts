import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  RECOVERY_DISMISSED_KEY,
  THEME_KEY,
  clearRecoveryDismissal,
  readRecoveryDismissal,
  readTheme,
  writeRecoveryDismissal,
  writeTheme,
} from '@/lib/browserStorage';

const EXPIRES = '2026-12-16T09:00:00+00:00';

afterEach(() => {
  vi.restoreAllMocks();
  window.sessionStorage.clear();
});

describe('recovery dismissal (sessionStorage)', () => {
  it('writes, reads and clears the expiresAt of the session', () => {
    expect(readRecoveryDismissal()).toBeNull();
    expect(writeRecoveryDismissal(EXPIRES)).toBe(true);
    expect(window.sessionStorage.getItem(RECOVERY_DISMISSED_KEY)).toBe(EXPIRES);
    expect(readRecoveryDismissal()).toBe(EXPIRES);
    clearRecoveryDismissal();
    expect(readRecoveryDismissal()).toBeNull();
  });

  it('ignores a stored value that is not an ISO time', () => {
    window.sessionStorage.setItem(RECOVERY_DISMISSED_KEY, 'true');
    expect(readRecoveryDismissal()).toBeNull();
  });

  it('refuses to write a value that is not an ISO time', () => {
    expect(writeRecoveryDismissal('yesterday')).toBe(false);
    expect(window.sessionStorage.getItem(RECOVERY_DISMISSED_KEY)).toBeNull();
  });

  it('answers null and false when the storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readRecoveryDismissal()).toBeNull();
    expect(writeRecoveryDismissal(EXPIRES)).toBe(false);
    expect(() => clearRecoveryDismissal()).not.toThrow();
    expect(readTheme()).toBeNull();
    expect(writeTheme('dark')).toBe(false);
  });
});

describe('theme (localStorage)', () => {
  it('stores light and dark', () => {
    expect(readTheme()).toBeNull();
    expect(writeTheme('dark')).toBe(true);
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(readTheme()).toBe('dark');
    writeTheme('light');
    expect(readTheme()).toBe('light');
  });

  it('ignores any other stored text', () => {
    window.localStorage.setItem(THEME_KEY, 'purple');
    expect(readTheme()).toBeNull();
  });
});
