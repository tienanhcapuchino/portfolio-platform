import { dictionaries, en, vi } from '@/i18n/messages';
import type { MessageKey } from '@/i18n/messages';

const U4_PREFIXES = ['nav.', 'security.', 'recovery.', 'theme.', 'toast.', 'turnstile.'];

describe('U4 messages', () => {
  const keys = Object.keys(vi) as MessageKey[];

  it('has every key in both languages, with text', () => {
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy();
      expect(vi[key], `vi ${key}`).toBeTruthy();
    }
    expect(Object.keys(en).sort()).toEqual([...keys].sort());
  });

  it('covers the groups of the shell and the bot check', () => {
    for (const prefix of U4_PREFIXES) {
      expect(
        keys.some((key) => key.startsWith(prefix)),
        prefix,
      ).toBe(true);
    }
    expect(vi['nav.soon']).toBe('Sắp có');
  });

  it('keeps the same placeholders in both languages', () => {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of keys) {
      expect(placeholders(en[key]), key).toEqual(placeholders(vi[key]));
    }
  });

  it('translates turnstile_failed and no other text leaks from the API', () => {
    expect(dictionaries.vi['error.turnstile_failed']).not.toBe(dictionaries.vi['error.generic']);
    expect(dictionaries.en['error.turnstile_failed']).not.toBe(dictionaries.en['error.generic']);
  });
});
