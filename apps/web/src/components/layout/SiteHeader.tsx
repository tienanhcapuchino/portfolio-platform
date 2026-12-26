import { features, type Locale } from '@/lib/config';
import { languageName, translator } from '@/lib/i18n';
import { markOf } from '@/lib/branding/mark';
import { localizedPath, otherLocale } from '@/lib/locale-path';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { NavProgress } from '@/components/layout/NavProgress';
import {
  BrandLink,
  MainNav,
  TabBar,
  type BrandLogo,
  type NavItem,
} from '@/components/layout/SiteNav';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { CommandPaletteButton } from '@/components/palette/CommandPaletteButton';

export type { NavItem } from '@/components/layout/SiteNav';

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
 * The frame of the top and the bottom of every page (U15): a header fixed at the top, with the brand, the menu, the language link
 * and the colour mode button, and, on a screen narrower than 48rem, a bar of tabs at the bottom in place of the menu. Both are
 * plain links, so they work without scripts, and only one of them is shown at a time (the stylesheet hides the other with
 * `display: none`, so it is neither read out nor reached with Tab).
 *
 * Blog is left out until the route exists, even when `FEATURE_BLOG` is on; `navItems` itself still lists it.
 */
export function SiteHeader({ locale, siteName, logo = null }: SiteHeaderProps) {
  const t = translator(locale);
  const other = otherLocale(locale);
  // Without a logo the mark is part of the visible text, so the label starts with it (WCAG 2.5.3, label in name).
  const brandName = logo ? siteName : `${markOf(siteName)} ${siteName}`;
  const items = navItems(locale).filter((item) => item.id !== 'blog');
  return (
    <>
      <header className="site-header" data-testid="site-header" data-parity="header">
        <div className="wrap site-header-row">
          <BrandLink
            href={localizedPath(locale, '/')}
            siteName={siteName}
            ariaLabel={t('header.home', { name: brandName })}
            logo={logo}
          />
          <nav className="main-nav" aria-label={t('nav.label')}>
            <MainNav items={items} />
          </nav>
          <div className="header-tools">
            <CommandPaletteButton label={t('palette.button')} />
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
        </div>
        <NavProgress />
      </header>
      <nav
        className="tab-bar"
        aria-label={t('nav.tabs')}
        data-testid="tab-bar"
        data-parity="mobile-tabs"
      >
        <TabBar items={items} />
      </nav>
    </>
  );
}
