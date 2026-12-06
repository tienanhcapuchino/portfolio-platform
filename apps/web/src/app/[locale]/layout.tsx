import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink } from '@/components/layout/SiteHeader';
import { profileOrNull, resolveLocale, siteNameOf, type LocaleParams } from '@/lib/page-data';

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode } & LocaleParams>) {
  const locale = await resolveLocale({ params });
  const siteName = siteNameOf(await profileOrNull('layout'), locale);
  return (
    <>
      <SkipLink locale={locale} />
      <SiteHeader locale={locale} siteName={siteName} />
      <main id="content" tabIndex={-1} className="site-main">
        {children}
      </main>
      <SiteFooter locale={locale} siteName={siteName} />
    </>
  );
}
