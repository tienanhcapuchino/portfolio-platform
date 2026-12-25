import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ProfilePage, PublicBranding } from '@portfolio/api-client';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { getProfilePage } from '@/lib/api/content';
import { defaultSiteName, isLocale, type Locale } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { tabTitle, type ShareImage } from '@/lib/seo';

export interface LocaleParams {
  readonly params: Promise<{ readonly locale: string }>;
}

/** The language of the address; a path with any other first segment is a page that does not exist. */
export async function resolveLocale({ params }: LocaleParams): Promise<Locale> {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  return locale;
}

/**
 * The profile page, or null when the API gives nothing now and nothing good is kept. The layout
 * and the metadata use it and must not fail: the page body decides what to show (PS20).
 */
export async function profileOrNull(route: string): Promise<ProfilePage | null> {
  try {
    const result = await getProfilePage(route);
    return result.kind === 'ok' ? result.data : null;
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return null;
    }
    throw error;
  }
}

/** The square picture of the profile for a shared link, or null without an avatar. */
export function avatarShareImage(page: ProfilePage | null, locale: Locale): ShareImage | null {
  const avatar = page?.profile?.avatar;
  return avatar ? { publicPath: avatar.publicPath, alt: pick(avatar.alt, locale) } : null;
}

/**
 * The name of the site. With the look of the site (U11) it is the name the API resolved: the name
 * the owner set, else the full name of the profile (BR21.4). Without it, and everywhere that does
 * not take part in U11 (the title, the structured data), it is the profile name as before.
 */
export function siteNameOf(
  page: ProfilePage | null,
  locale: Locale,
  branding: PublicBranding | null = null,
): string {
  return branding?.siteName ?? pick(page?.profile?.fullName, locale) ?? defaultSiteName();
}

/** The tab of the page that is not found ("Not found · Name"), for the language tree and for the paths outside it. */
export async function notFoundMetadata(locale: Locale): Promise<Metadata> {
  const profile = await profileOrNull('not-found');
  const label = translator(locale)('error.notFound.crumb');
  return { title: { absolute: tabTitle(label, siteNameOf(profile, locale)) } };
}
