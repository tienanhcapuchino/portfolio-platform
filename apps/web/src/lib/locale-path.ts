import { DEFAULT_LOCALE, type Locale } from '@/lib/config';

/**
 * The language of a page is decided by the path alone (PS1): `/vi` and `/vi/...` are Vietnamese,
 * every other path is English. Nothing here reads a header or a stored choice.
 */
export function localeOfPath(pathname: string): Locale {
  return pathname === '/vi' || pathname.startsWith('/vi/') ? 'vi' : DEFAULT_LOCALE;
}

/** The path without its language prefix: `/vi/projects` and `/projects` both give `/projects`. */
export function stripLocale(pathname: string): string {
  if (pathname === '/vi' || pathname === '/en') {
    return '/';
  }
  if (pathname.startsWith('/vi/') || pathname.startsWith('/en/')) {
    return pathname.slice(3);
  }
  return pathname;
}

/** A language independent path (`/projects`) in the language: English has no prefix, Vietnamese has `/vi`. */
export function localizedPath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (locale === 'en') {
    return clean;
  }
  return clean === '/' ? '/vi' : `/vi${clean}`;
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'en' ? 'vi' : 'en';
}

/** The address of the same page in the other language: what the language link and the command palette open (PS1). */
export function pathInOtherLanguage(locale: Locale, pathname: string): string {
  return localizedPath(otherLocale(locale), stripLocale(pathname));
}

/** Paths the proxy leaves alone: no language rewrite and no redirect (SD3). */
const NEUTRAL_PREFIXES = [
  '/internal',
  '/api',
  '/_next',
  '/media',
  '/og',
  '/sitemap.xml',
  '/rss.xml',
  '/robots.txt',
  '/icon.svg',
  '/favicon.ico',
] as const;

export function isNeutralPath(pathname: string): boolean {
  return NEUTRAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
