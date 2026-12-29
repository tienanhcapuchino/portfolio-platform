import type { CvAvailability, LinkResponse, ProjectSummary } from '@portfolio/api-client';
import { CommandPaletteHost } from '@/components/palette/CommandPaletteHost';
import { cvLanguage } from '@/components/pages/CvAction';
import { features, type Locale } from '@/lib/config';
import { linkOfKind, pick, projectsFor } from '@/lib/content/localized';
import { orderProjects } from '@/lib/content/project-order';
import { languageName, translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface CommandPaletteProps {
  readonly locale: Locale;
  readonly projects: readonly ProjectSummary[];
  readonly links: readonly LinkResponse[];
  /** Null when the API did not say: the command is there and the download answers for itself (as `CvAction`). */
  readonly cv: CvAvailability | null;
}

/**
 * The data of the command palette, read on the server (no call from the browser, so the content policy stays as it is) and given
 * to the client part as plain props. A link the profile does not have, and a page whose feature is off, make no command.
 */
export function CommandPalette({ locale, projects, links, cv }: CommandPaletteProps) {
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
  const shown = orderProjects(projectsFor(projects, locale)).ordered.flatMap((project) => {
    const title = pick(project.title, locale);
    return title === null
      ? []
      : [
          {
            slug: project.slug,
            title,
            href: localizedPath(locale, `/projects/${project.slug}`),
            tags: project.tags,
          },
        ];
  });
  const extra: { label: string; href: string }[] = [];
  const email = linkOfKind(links, 'email');
  const github = linkOfKind(links, 'github');
  const linkedin = linkOfKind(links, 'linkedin');
  if (github?.url) {
    extra.push({ label: t('palette.github'), href: github.url });
  }
  if (linkedin?.url) {
    extra.push({ label: t('palette.linkedin'), href: linkedin.url });
  }
  // The address alone: the link of the profile may be written as `mailto:a@b.c?subject=…`.
  const address = email?.url ? email.url.replace(/^mailto:/i, '').split('?')[0] : null;
  const cvLang = cvLanguage(locale, cv);
  return (
    <CommandPaletteHost
      locale={locale}
      pages={pages}
      projects={shown}
      links={extra}
      email={address}
      cvLang={cvLang}
      messages={{
        label: t('palette.label'),
        placeholder: t('palette.placeholder'),
        search: t('palette.search'),
        hint: t('palette.hint'),
        empty: t('palette.empty'),
        openProject: t('palette.openProject', { n: '{n}', title: '{title}' }),
        downloadCv:
          cvLang === null || cvLang === locale
            ? t('palette.downloadCv')
            : t('cv.downloadOther', { language: languageName(cvLang, locale) }),
        cvLoading: t('cv.loading'),
        cvRateLimited: t('cv.rateLimited'),
        cvUnavailable: t('cv.unavailable', { language: languageName(cvLang ?? locale, locale) }),
        cvError: t('cv.error'),
        copyEmail: t('palette.email'),
        emailCopied: t('palette.emailCopied', { email: address ?? '' }),
        emailNotCopied: t('palette.emailNotCopied', { email: address ?? '' }),
        toggleTheme: t('palette.toggleTheme'),
        switchLanguage: t('palette.switchLanguage'),
      }}
    />
  );
}
