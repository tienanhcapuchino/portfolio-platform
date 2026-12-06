import { notFound } from 'next/navigation';
import type { ProfilePage } from '@portfolio/api-client';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { getProfilePage } from '@/lib/api/content';
import { defaultSiteName, isLocale, type Locale } from '@/lib/config';
import { pick } from '@/lib/content/localized';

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

export function siteNameOf(page: ProfilePage | null, locale: Locale): string {
  return pick(page?.profile?.fullName, locale) ?? defaultSiteName();
}
