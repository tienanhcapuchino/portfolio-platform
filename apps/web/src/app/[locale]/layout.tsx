import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink } from '@/components/layout/SiteHeader';
import { CommandPalette } from '@/components/palette/CommandPalette';
import { Toast } from '@/components/ui/Toast';
import { getCvAvailability, getProjects } from '@/lib/api/content';
import { getPublicBranding } from '@/lib/api/branding';
import { brandLogoOf } from '@/lib/branding/model';
import { profileOrNull, resolveLocale, siteNameOf, type LocaleParams } from '@/lib/page-data';

/**
 * Order in the DOM: skip link, header (with the bar of tabs after it), content, footer. The header is fixed at the top and the tab
 * bar at the bottom of a small screen, whatever their place in the markup.
 *
 * The logo, the site name and the copyright come from the look of the site (U11); when it cannot
 * be read the page is drawn with the defaults and the name of the profile (BR27.3).
 */
export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode } & LocaleParams>) {
  const locale = await resolveLocale({ params });
  const [page, branding, projects, cv] = await Promise.all([
    profileOrNull('layout'),
    getPublicBranding(locale),
    // The palette lists the projects; when they cannot be read it has the pages only.
    getProjects('layout').catch(() => null),
    getCvAvailability('layout').catch(() => null),
  ]);
  const siteName = siteNameOf(page, locale, branding);
  return (
    <>
      <SkipLink locale={locale} />
      <CommandPalette
        locale={locale}
        projects={projects?.kind === 'ok' ? projects.data : []}
        links={page?.profile?.links ?? []}
        cv={cv?.kind === 'ok' ? cv.data : null}
      />
      <SiteHeader locale={locale} siteName={siteName} logo={brandLogoOf(branding)} />
      <main id="content" tabIndex={-1} className="site-main">
        {children}
      </main>
      <SiteFooter
        locale={locale}
        siteName={siteName}
        copyrightText={branding?.copyrightText}
        links={page?.profile?.links ?? []}
      />
      <Toast />
    </>
  );
}
