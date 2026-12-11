/**
 * The field rules of the contact form, the same as the API's `ContactRequestValidator`: values are
 * trimmed, lengths count Unicode code points, and each field gets its first error only.
 */
export const CONTACT_FIELDS = ['name', 'email', 'body'] as const;
export type ContactField = (typeof CONTACT_FIELDS)[number];
export type FieldErrorCode = 'required' | 'too_short' | 'too_long' | 'invalid_format';
export type ContactValues = Record<ContactField, string>;
export type FieldErrors = Partial<Record<ContactField, FieldErrorCode>>;

export const LIMITS: Record<ContactField, { readonly min: number; readonly max: number }> = {
  name: { min: 1, max: 100 },
  email: { min: 1, max: 254 },
  body: { min: 10, max: 5000 },
};

// What .NET calls white space (`char.IsWhiteSpace`); `String.prototype.trim` differs slightly.
const SPACE = '[\\t\\n\\v\\f\\r\\x85\\p{Zs}\\p{Zl}\\p{Zp}]';
const EDGES = new RegExp(`^${SPACE}+|${SPACE}+$`, 'gu');
const ANY_SPACE = new RegExp(SPACE, 'u');
// A control character other than a line break and a tab.
const FORBIDDEN_CONTROL = /(?![\n\r\t])\p{Cc}/u;

export const trimmed = (value: string): string => value.replace(EDGES, '');

/** The length as the API counts it: code points of the trimmed text. */
export const lengthOf = (value: string): number => [...trimmed(value)].length;

/** Exactly one `@`, text on both sides, a dot inside the domain and no blank anywhere. */
export function isEmailAddress(email: string): boolean {
  const parts = email.split('@');
  if (ANY_SPACE.test(email) || parts.length !== 2 || parts[0] === '') {
    return false;
  }
  const domain = parts[1]!;
  return domain.includes('.') && !domain.startsWith('.') && !domain.endsWith('.');
}

export function validateField(field: ContactField, raw: string): FieldErrorCode | null {
  const value = trimmed(raw);
  const length = [...value].length;
  if (length === 0) {
    return 'required';
  }
  if (length < LIMITS[field].min) {
    return 'too_short';
  }
  if (length > LIMITS[field].max) {
    return 'too_long';
  }
  if (FORBIDDEN_CONTROL.test(value) || (field === 'email' && !isEmailAddress(value))) {
    return 'invalid_format';
  }
  return null;
}

export function validateContact(values: ContactValues): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of CONTACT_FIELDS) {
    const error = validateField(field, values[field]);
    if (error !== null) {
      errors[field] = error;
    }
  }
  return errors;
}
