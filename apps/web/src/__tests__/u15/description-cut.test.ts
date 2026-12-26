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

describe('no joining word before the ellipsis (11c)', () => {
  it.each([
    [
      'Lịch sử khuôn mặt và màn hình xem trực tiếp và cảnh báo',
      49,
      'Lịch sử khuôn mặt và màn hình xem trực tiếp…',
    ],
    ['Face history, a live view and alerts', 30, 'Face history, a live view…'],
    // Repeats while the word before is one as well.
    ['Robots bring the gift to the customer', 26, 'Robots bring the gift…'],
    ['Báo cáo gửi cho các khách hàng lớn', 21, 'Báo cáo gửi…'],
    // A mark left by a removed word goes with it.
    ['Kho, sản xuất, và giao hàng tận nơi', 19, 'Kho, sản xuất…'],
    // Only a whole word: "begin" ends in "in", "Android" in "and" nowhere.
    ['Where the orders begin every morning', 24, 'Where the orders begin…'],
  ])('cuts %j at %i', (text, max, expected) => {
    expect(truncateDescription(text, max)).toBe(expected);
  });

  it('keeps a whole sentence that ends with such a word', () => {
    const first = `${'alpha beta '.repeat(8)}is what it runs on.`;

    expect(truncateDescription(`${first} ${'and more words follow '.repeat(8)}`)).toBe(first);
  });
});
