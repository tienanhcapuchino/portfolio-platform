import type { Metadata } from 'next';
import { FeaturedCases } from '@/components/pages/FeaturedCases';
import { ProjectIndex } from '@/components/pages/ProjectsParts';
import { getProjects } from '@/lib/api/content';
import { projectsFor } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import {
  avatarShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
import { Crumbs } from '@/components/layout/Crumbs';
import { buildMetadata, tabTitle } from '@/lib/seo';

type Props = LocaleParams & {
  readonly searchParams: Promise<{ readonly tag?: string | string[] }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const profile = await profileOrNull('/projects');
  return buildMetadata({
    locale,
    path: '/projects',
    title: tabTitle(t('seo.projects.title'), siteNameOf(profile, locale)),
    description: t('seo.projects.description'),
    available: ['en', 'vi'],
    image: avatarShareImage(profile, locale),
  });
}

export default async function ProjectsPage(props: Props) {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const { tag } = await props.searchParams;
  const selected = typeof tag === 'string' && tag !== '' ? tag : null;

  const result = await getProjects('/projects');
  const all = result.kind === 'ok' ? projectsFor(result.data, locale) : [];
  // The list is told newest first, by the month the work started; a project without a period goes last.
  const newestFirst = [...all].sort((left, right) =>
    (right.period?.start ?? '').localeCompare(left.period?.start ?? ''),
  );
  // The three cases of the home page, in the order the owner set (`homeCaseOrder`).
  const featured = all
    .filter((project) => project.showcase?.homeCaseOrder != null)
    .sort((a, b) => (a.showcase?.homeCaseOrder ?? 0) - (b.showcase?.homeCaseOrder ?? 0))
    .slice(0, 3);

  return (
    <div className="page projects" data-testid="projects-page">
      <Crumbs locale={locale} trail={[{ label: t('projects.title') }]} />
      <div className="wrap" data-parity="app">
        <header className="head" data-parity="page-head">
          {all.length > 0 ? (
            <span className="eyebrow">{t('projects.eyebrow', { count: all.length })}</span>
          ) : null}
          <h1>{t('projects.title')}</h1>
          <p>{t('projects.lead')}</p>
        </header>
        {all.length === 0 ? (
          <p className="fine" data-testid="projects-empty">
            {t('projects.empty')}
          </p>
        ) : (
          <>
            <FeaturedCases locale={locale} projects={featured} />
            <h2 className="pj-all" data-parity="all-title">
              {t('projects.all')}
            </h2>
            <ProjectIndex
              locale={locale}
              projects={newestFirst}
              labels={{
                filter: t('projects.filter.label'),
                all: t('projects.filter.all'),
                count: t('projects.count'),
              }}
              initialTag={selected}
            />
          </>
        )}
      </div>
    </div>
  );
}
