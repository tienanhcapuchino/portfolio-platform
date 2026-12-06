import type { Locale } from '@/lib/config';
import { features } from '@/lib/config';
import { languageName, translator } from '@/lib/i18n';
import { localizedPath, otherLocale } from '@/lib/locale-path';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { SiteNav, type NavItem } from '@/components/layout/SiteNav';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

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
}

export function SiteHeader({ locale, siteName }: SiteHeaderProps) {
  const t = translator(locale);
  const other = otherLocale(locale);
  return (
    <header className="site-header" data-testid="site-header">
      <div className="site-header-inner">
        <a
          className="brand"
          href={localizedPath(locale, '/')}
          aria-label={`${siteName} - ${t('site.homeLink')}`}
          data-testid="brand"
        >
          {siteName}
        </a>
        <SiteNav
          items={navItems(locale)}
          navLabel={t('nav.label')}
          menuLabel={t('nav.menu')}
          closeLabel={t('nav.closeMenu')}
        />
        <div className="header-tools">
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
    </header>
  );
}
