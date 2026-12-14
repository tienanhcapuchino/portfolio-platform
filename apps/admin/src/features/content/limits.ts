import type { Language, Localized } from './contentApi';

/** The limits of a write (BR1.2, BR5.2, BR5.5, BR6.1, BR7.1); the server decides in the end. */
export const LIMITS = {
  slug: 100,
  title: 120,
  projectSummary: 300,
  body: 100_000,
  profileName: 120,
  profileHeadline: 200,
  profileSummary: 5_000,
  linkLabel: 60,
  linkUrl: 500,
  organization: 160,
  role: 160,
  description: 5_000,
  achievement: 500,
  skill: 80,
} as const;

export const LANGUAGES: readonly Language[] = ['en', 'vi'];

export const emptyLocalized = (): { vi: string; en: string } => ({ vi: '', en: '' });

/** What the API sends as `null` the form holds as an empty string. */
export function localizedOf(value: Localized | null | undefined): { vi: string; en: string } {
  return { vi: value?.vi ?? '', en: value?.en ?? '' };
}

/** What goes to the API: an empty text is sent as `null`, so "no text" is one thing. */
export function localizedBody(value: { vi: string; en: string }): Localized {
  return {
    vi: value.vi.trim() === '' ? null : value.vi,
    en: value.en.trim() === '' ? null : value.en,
  };
}

const blank = (text: string) => text.trim() === '';

export function isBlank(text: string | null | undefined): boolean {
  return blank(text ?? '');
}

/** Lower case, no accents, single hyphens, at most 100 characters (BR1.5); empty when nothing is left. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, LIMITS.slug)
    .replace(/-+$/g, '');
}

/** The slug pattern of the API: lower case letters and digits joined by single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type LinkKind = 'Email' | 'Github' | 'Linkedin' | 'Website' | 'Other';
export const LINK_KINDS: readonly LinkKind[] = ['Email', 'Github', 'Linkedin', 'Website', 'Other'];

/** The API names a kind in lower case ("email"); the form uses the capitalised names of LINK_KINDS. */
export function linkKindOf(kind: string): LinkKind {
  return LINK_KINDS.find((known) => known.toLowerCase() === kind.toLowerCase()) ?? 'Other';
}

/** An email link is a `mailto:`, every other kind an absolute http or https address without spaces (BR5.5). */
export function linkUrlValid(kind: string, url: string): boolean {
  if (url.length === 0 || url.length > LIMITS.linkUrl || /\s/.test(url)) {
    return false;
  }
  if (kind === 'Email') {
    return /^mailto:[^\s@]+@[^\s@]+$/i.test(url);
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** The ids of the library images in a text, from `/media/{id}`. */
export function mediaPathOf(id: string): string {
  return `/media/${id}`;
}
