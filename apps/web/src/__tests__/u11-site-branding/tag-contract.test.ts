// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STATIC_TAGS } from '@/lib/revalidation';

const API_FILE = '../../../../../src/Portfolio.Application/Revalidation/RevalidationTags.cs';
const CONSTANT = /public const string \w+\s*=\s*"([a-z]+)";/g;

/** The tags the API announces: the `public const string` values of `RevalidationTags` (NFR22.13). */
function apiTags(): string[] {
  const source = readFileSync(fileURLToPath(new URL(API_FILE, import.meta.url)), 'utf8');
  return [...source.matchAll(CONSTANT)].map((match) => match[1]!);
}

describe('the tags of the web and of the API (NFR22.13)', () => {
  it('read the constants of the API file, not an empty list', () => {
    expect(apiTags().length).toBeGreaterThanOrEqual(7);
  });

  it('are the same set, so a save of the settings reaches a tag the web knows', () => {
    expect([...apiTags()].sort()).toEqual([...STATIC_TAGS].sort());
  });

  it('both contain branding', () => {
    expect(apiTags()).toContain('branding');
    expect(STATIC_TAGS.has('branding')).toBe(true);
  });
});
