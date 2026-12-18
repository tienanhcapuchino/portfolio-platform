import type { Locale } from '@/lib/config';
import { features } from '@/lib/config';
import { languageName, translator } from '@/lib/i18n';
import { localizedPath, otherLocale } from '@/lib/locale-path';
import { DockNav, type BrandLogo, type NavItem } from '@/components/layout/DockNav';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export type { NavItem } from '@/components/layout/DockNav';

export function SkipLink({ locale }: { readonly locale: Locale }) {
  const t = translator(locale);
  return (
    <a className="skip-link" href="#content" data-testid="skip-link">
      {t('site.skip')}
    </a>
  );
}

/** The links of the header: Blog and Contact exist only when their feature is on (PS16). */
export function navItems(locale: Locale): NavItem[] {
  const t = translator(locale);
  const flags = features();
  const entries: { id: string; path: string; label: string }[] = [
    { id: 'home', path: '/', label: t('nav.home') },
    { id: 'projects', path: '/projects', label: t('nav.projects') },
    { id: 'cv', path: '/cv', label: t('nav.cv') },
  ];
  if (flags.blog) {
    entries.push({ id: 'blog', path: '/blog', label: t('nav.blog') });
  }
  if (flags.contact) {
    entries.push({ id: 'contact', path: '/contact', label: t('nav.contact') });
  }
  return entries.map((entry) => ({ ...entry, href: localizedPath(locale, entry.path) }));
}

export interface SiteHeaderProps {
  readonly locale: Locale;
  readonly siteName: string;
  /** The logo the owner chose for the public site, or none: the name then shows as text (BR22.1). */
  readonly logo?: BrandLogo | null;
}

/**
 * The floating dock, fixed at the bottom of the screen: the links, the language link and the
 * colour mode button. It is the last element of the page in the DOM. `DOCK_SCRIPT` hides it
 * while the visitor scrolls down by setting `data-hidden` and `inert` on this element, which is
 * why the element has `suppressHydrationWarning` and why neither attribute appears here: without
 * scripts the dock is always shown.
 *
 * Blog is left out of the dock until the route exists, even when `FEATURE_BLOG` is on; `navItems`
 * itself still lists it.
 */
export function SiteHeader({ locale, siteName, logo = null }: SiteHeaderProps) {
  const t = translator(locale);
  const other = otherLocale(locale);
  const items = navItems(locale).filter((item) => item.id !== 'blog');
  return (
    <header className="site-dock" data-testid="site-header" suppressHydrationWarning>
      <nav className="dock-inner" aria-label={t('nav.label')}>
        <DockNav
          items={items}
          siteName={siteName}
          homeAriaLabel={`${siteName} - ${t('site.homeLink')}`}
          logo={logo}
        />
        <div className="dock-tools">
          <LanguageSwitch
            locale={locale}
            otherName={languageName(other, other)}
            label={t('lang.switchTo', { language: languageName(other, locale) })}
          />
          <ThemeToggle
            label={t('theme.toggle')}
            toDark={t('theme.toDark')}
            toLight={t('theme.toLight')}
          />
        </div>
      </nav>
    </header>
  );
}
