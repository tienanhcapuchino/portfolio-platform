import { describe, expect, it } from 'vitest';
import { readRuntimeConfig } from '@/lib/config';

function windowWith(config: unknown): Window {
  return { __CONFIG__: config } as unknown as Window;
}

describe('readRuntimeConfig', () => {
  it('reads the API address and the Turnstile site key, trimmed', () => {
    expect(
      readRuntimeConfig(windowWith({ apiUrl: ' /api ', turnstileSiteKey: ' 0x4AAA ' })),
    ).toEqual({
      apiUrl: '/api',
      turnstileSiteKey: '0x4AAA',
    });
  });

  it('treats an absent or odd site key as empty (the bot check is off)', () => {
    expect(readRuntimeConfig(windowWith({ apiUrl: '/' }))?.turnstileSiteKey).toBe('');
    expect(
      readRuntimeConfig(windowWith({ apiUrl: '/', turnstileSiteKey: 7 }))?.turnstileSiteKey,
    ).toBe('');
  });

  it('is null without an API address', () => {
    expect(readRuntimeConfig(windowWith({ turnstileSiteKey: 'key' }))).toBeNull();
    expect(readRuntimeConfig(windowWith({ apiUrl: '  ' }))).toBeNull();
    expect(readRuntimeConfig(windowWith(undefined))).toBeNull();
  });
});
