import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { DOCK_SCRIPT } from '@/components/layout/dock-script';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink } from '@/components/layout/SiteHeader';
import { getPublicBranding } from '@/lib/api/branding';
import { brandLogoOf } from '@/lib/branding/model';
import { profileOrNull, resolveLocale, siteNameOf, type LocaleParams } from '@/lib/page-data';

/**
 * Order in the DOM: skip link, content, footer, then the dock (it floats at the bottom of the
 * screen whatever its place in the markup), then the script of the dock, so the dock is in the
 * page when the script runs. The script carries the nonce of the request, like `BOOT_SCRIPT`.
 *
 * The logo, the site name and the copyright come from the look of the site (U11); when it cannot
 * be read the page is drawn with the defaults and the name of the profile (BR27.3).
 */
export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode } & LocaleParams>) {
  const locale = await resolveLocale({ params });
  const [page, branding] = await Promise.all([profileOrNull('layout'), getPublicBranding(locale)]);
  const siteName = siteNameOf(page, locale, branding);
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <>
      <SkipLink locale={locale} />
      <main id="content" tabIndex={-1} className="site-main">
        {children}
      </main>
      <SiteFooter locale={locale} siteName={siteName} copyrightText={branding?.copyrightText} />
      <SiteHeader locale={locale} siteName={siteName} logo={brandLogoOf(branding)} />
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: DOCK_SCRIPT }} />
    </>
  );
}
