import { describe, expect, it } from 'vitest';
import { truncateDescription } from '@/lib/seo';

describe('the description for a shared link (10c)', () => {
  it('leaves a short text as it is, blanks collapsed', () => {
    expect(truncateDescription('A  short\n text.')).toBe('A short text.');
  });

  it('ends after the last whole sentence that fits, when it says enough', () => {
    const first = `${'alpha beta '.repeat(8)}at tienanh2709.id.vn today.`;
    const text = `${first} ${'and more words follow '.repeat(8)}`;

    expect(truncateDescription(text)).toBe(first);
  });

  it('ends after a whole word when the only sentence is too short', () => {
    const cut = truncateDescription(`Short one. ${'integration '.repeat(20)}`);

    expect(cut).toBe(`Short one. ${'integration '.repeat(12).trim()}…`);
    expect(cut.length).toBeLessThanOrEqual(160);
  });

  it('leaves no lonely mark before the ellipsis', () => {
    expect(truncateDescription('one two, three', 10)).toBe('one two…');
    expect(truncateDescription('one two - three', 11)).toBe('one two…');
  });

  it('cuts Vietnamese between words', () => {
    const word = 'Nguyễn';
    const cut = truncateDescription(`${word} `.repeat(40));

    expect(cut.endsWith(`${word}…`)).toBe(true);
    expect(
      cut
        .replace('…', '')
        .split(' ')
        .every((part) => part === word),
    ).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(160);
  });

  it('cuts a text without any blank at the limit', () => {
    expect(truncateDescription('x'.repeat(300))).toBe(`${'x'.repeat(159)}…`);
  });
});
