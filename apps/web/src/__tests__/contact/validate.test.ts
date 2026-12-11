// @vitest-environment node
import {
  isEmailAddress,
  lengthOf,
  trimmed,
  validateContact,
  validateField,
} from '@/lib/contact/validate';

const valid = { name: 'An', email: 'an@example.test', body: 'x'.repeat(10) };

describe('the field rules (same as the API)', () => {
  it.each([
    ['name', 'a', null],
    ['name', 'a'.repeat(100), null],
    ['name', 'a'.repeat(101), 'too_long'],
    ['name', '   ', 'required'],
    ['body', 'x'.repeat(9), 'too_short'],
    ['body', 'x'.repeat(10), null],
    ['body', 'x'.repeat(5000), null],
    ['body', 'x'.repeat(5001), 'too_long'],
    ['body', `  ${'x'.repeat(9)}  `, 'too_short'],
  ] as const)('%s of this length gives %s', (field, value, expected) => {
    expect(validateField(field, value)).toBe(expected);
  });

  it('counts code points, not UTF-16 units', () => {
    expect(lengthOf('😀'.repeat(100))).toBe(100);
    expect(validateField('name', '😀'.repeat(100))).toBeNull();
    expect(validateField('name', '😀'.repeat(101))).toBe('too_long');
  });

  it('limits the email at 254', () => {
    const domain = '@example.test';

    expect(validateField('email', 'a'.repeat(254 - domain.length) + domain)).toBeNull();
    expect(validateField('email', 'a'.repeat(255 - domain.length) + domain)).toBe('too_long');
  });

  it.each([
    'plain',
    '@example.test',
    'a@',
    'a@@example.test',
    'a@b@example.test',
    'a@localhost',
    'a@.test',
    'a@test.',
    'a b@example.test',
    'a@exam ple.test',
  ])('refuses the address %j', (email) => {
    expect(isEmailAddress(email)).toBe(false);
    expect(validateField('email', email)).toBe('invalid_format');
  });

  it('accepts line breaks and tabs but no other control character', () => {
    expect(validateField('body', 'line one\r\n\tline two')).toBeNull();
    expect(validateField('body', 'text with \u0000 inside')).toBe('invalid_format');
    expect(validateField('name', 'A\u007fn')).toBe('invalid_format');
    expect(validateField('email', 'a\u0001@example.test')).toBe('invalid_format');
  });

  it('trims what .NET calls white space', () => {
    expect(trimmed('\u0085　 a b  \n')).toBe('a b');
  });

  it('gives one error for each wrong field and none for a right form', () => {
    expect(validateContact(valid)).toEqual({});
    expect(validateContact({ name: '', email: 'no', body: 'short' })).toEqual({
      name: 'required',
      email: 'invalid_format',
      body: 'too_short',
    });
  });
});
