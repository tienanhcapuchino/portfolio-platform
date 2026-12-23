import type { Metadata } from 'next';
import { FeaturedCases, ProjectRow } from '@/components/pages/ProjectsParts';
import { TagFilter } from '@/components/pages/TagFilter';
import { getProjects } from '@/lib/api/content';
import { FEATURED_LIMIT, commonTags, projectsFor } from '@/lib/content/localized';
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
  const shown = selected
    ? newestFirst.filter((project) => project.tags.includes(selected))
    : newestFirst;
  const featured = all.filter((project) => project.featured).slice(0, FEATURED_LIMIT);

  return (
    <div className="page projects" data-testid="projects-page">
      <Crumbs locale={locale} trail={[{ label: t('projects.title') }]} />
      <header className="head">
        {all.length > 0 ? (
          <span className="eyebrow">{t('projects.eyebrow', { count: all.length })}</span>
        ) : null}
        <h1>{t('projects.title')}</h1>
        <p className="lead">{t('projects.lead')}</p>
      </header>
      {all.length === 0 ? (
        <p className="muted" data-testid="projects-empty">
          {t('projects.empty')}
        </p>
      ) : (
        <>
          <FeaturedCases locale={locale} projects={featured} />
          <h2 className="pj-all">{t('projects.all')}</h2>
          <TagFilter locale={locale} tags={commonTags(all, selected)} selected={selected} />
          {shown.length === 0 ? (
            <p className="muted" data-testid="projects-none">
              {t('projects.filter.none')}
            </p>
          ) : (
            <>
              <ul className="index" data-testid="project-list">
                {shown.map((project) => (
                  <ProjectRow key={project.slug} locale={locale} project={project} />
                ))}
              </ul>
              <p className="fine" data-testid="projects-count" aria-live="polite">
                {t('projects.count', { shown: shown.length, total: all.length })}
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
