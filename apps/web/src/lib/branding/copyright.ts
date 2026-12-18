/** The copyright text when none is saved (BR21.5, BR25.2). */
export const DEFAULT_COPYRIGHT_TEMPLATE = '© {year} {name}';

/** A placeholder is a `{`, text with no brace and a `}` (BR25.1); braces that make no pair are plain text. */
const PAIR = /\{[^{}]*\}/g;

/**
 * The copyright line the visitor sees (BR25.2): one pass that puts the year and the site name in,
 * so a value that was put in is never scanned again. An empty or missing template is the default
 * one; a pair that is neither `{year}` nor `{name}` stays as written. The result is plain text for
 * a React text node, which escapes it (BR25.4).
 */
export function renderCopyright(
  template: string | null | undefined,
  year: number,
  siteName: string,
): string {
  const source = template?.trim() || DEFAULT_COPYRIGHT_TEMPLATE;
  return source.replace(PAIR, (pair) => {
    switch (pair) {
      case '{year}':
        return String(year);
      case '{name}':
        return siteName;
      default:
        return pair;
    }
  });
}
