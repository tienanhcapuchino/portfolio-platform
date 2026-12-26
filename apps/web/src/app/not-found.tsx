import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink } from '@/components/layout/SiteHeader';
import { CommandPalette } from '@/components/palette/CommandPalette';
import { getPublicBranding } from '@/lib/api/branding';
import { brandLogoOf } from '@/lib/branding/model';
import { isLocale } from '@/lib/config';
import { notFoundMetadata, profileOrNull, siteNameOf } from '@/lib/page-data';

export async function generateMetadata(): Promise<Metadata> {
  const requested = (await headers()).get('x-locale');
  return notFoundMetadata(isLocale(requested) ? requested : 'en');
}

/**
 * Only reached by paths outside the language tree (for example an unknown file under /media). No layout of a language is around
 * it, so it draws the header and the footer itself.
 */
export default async function NotFound() {
  const requested = (await headers()).get('x-locale');
  const locale = isLocale(requested) ? requested : 'en';
  const [page, branding] = await Promise.all([profileOrNull('layout'), getPublicBranding(locale)]);
  const siteName = siteNameOf(page, locale, branding);
  return (
    <>
      <SkipLink locale={locale} />
      <CommandPalette locale={locale} projects={[]} links={page?.profile?.links ?? []} cv={null} />
      <SiteHeader locale={locale} siteName={siteName} logo={brandLogoOf(branding)} />
      <main id="content" tabIndex={-1} className="site-main" data-testid="root-not-found">
        <ErrorPage locale={locale} kind="not-found" />
      </main>
      <SiteFooter
        locale={locale}
        siteName={siteName}
        copyrightText={branding?.copyrightText}
        links={page?.profile?.links ?? []}
      />
    </>
  );
}
