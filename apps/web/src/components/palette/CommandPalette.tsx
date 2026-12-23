import type { LinkResponse, ProjectSummary } from '@portfolio/api-client';
import { CommandPaletteHost } from '@/components/palette/CommandPaletteHost';
import { features, type Locale } from '@/lib/config';
import { linkOfKind, pick, projectsFor } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface CommandPaletteProps {
  readonly locale: Locale;
  readonly projects: readonly ProjectSummary[];
  readonly links: readonly LinkResponse[];
}

/**
 * The data of the command palette, read on the server (no call from the browser, so the content policy stays as it is) and given
 * to the client part as plain props. A link the profile does not have, and a page whose feature is off, make no command.
 */
export function CommandPalette({ locale, projects, links }: CommandPaletteProps) {
  const t = translator(locale);
  const flags = features();
  const page = (label: string, path: string) => ({
    label: t('palette.goTo', { page: label }),
    href: localizedPath(locale, path),
  });
  const pages = [
    page(t('nav.home'), '/'),
    page(t('nav.projects'), '/projects'),
    page(t('nav.cv'), '/cv'),
    ...(flags.contact ? [page(t('nav.contact'), '/contact')] : []),
    page(t('footer.privacy'), '/privacy'),
  ];
  const shown = projectsFor(projects, locale).flatMap((project) => {
    const title = pick(project.title, locale);
    return title === null
      ? []
      : [{ slug: project.slug, title, href: localizedPath(locale, `/projects/${project.slug}`) }];
  });
  const extra: { label: string; href: string }[] = [];
  const email = linkOfKind(links, 'email');
  const github = linkOfKind(links, 'github');
  const linkedin = linkOfKind(links, 'linkedin');
  if (email?.url) {
    extra.push({
      label: t('palette.email'),
      href: email.url.startsWith('mailto:') ? email.url : `mailto:${email.url}`,
    });
  }
  if (github?.url) {
    extra.push({ label: t('palette.github'), href: github.url });
  }
  if (linkedin?.url) {
    extra.push({ label: t('palette.linkedin'), href: linkedin.url });
  }
  return (
    <CommandPaletteHost
      locale={locale}
      pages={pages}
      projects={shown}
      links={extra}
      cvHref={`/api/public/cv.pdf?lang=${locale}`}
      messages={{
        label: t('palette.label'),
        placeholder: t('palette.placeholder'),
        search: t('palette.search'),
        hint: t('palette.hint'),
        empty: t('palette.empty'),
        openProject: t('palette.openProject', { n: '{n}', title: '{title}' }),
        downloadCv: t('palette.downloadCv'),
        toggleTheme: t('palette.toggleTheme'),
        switchLanguage: t('palette.switchLanguage'),
      }}
    />
  );
}
