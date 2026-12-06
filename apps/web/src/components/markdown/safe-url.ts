/** Public path of the media library: one slash, then `media/` (images of the site only, NFR6.27). */
const MEDIA_PATH = /^\/media\/[^/]/;
// Control characters and a backslash change what a browser does with an address.
function hasForbiddenCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

/**
 * The address transform of the Markdown of the site (SD2). A link keeps `http:`, `https:`,
 * `mailto:`, an absolute path with one slash, `#` and `?`; an image keeps only a path of the media
 * library of this site. Anything else (`javascript:`, `data:`, `//host`, a backslash, a control
 * character) becomes an empty text, and the element is not drawn with it.
 */
export function safeUrl(url: string, key: string): string {
  const value = url.trim();
  if (value === '' || hasForbiddenCharacter(value)) {
    return '';
  }
  if (key === 'src') {
    return MEDIA_PATH.test(value) && !value.split('/').includes('..') ? value : '';
  }
  if (key !== 'href') {
    return '';
  }
  if (value.startsWith('#') || value.startsWith('?')) {
    return value;
  }
  if (value.startsWith('//')) {
    return '';
  }
  if (value.startsWith('/')) {
    return value;
  }
  try {
    return ['http:', 'https:', 'mailto:'].includes(new URL(value).protocol) ? value : '';
  } catch {
    return '';
  }
}

export function isExternal(href: string): boolean {
  return /^https?:/i.test(href);
}
