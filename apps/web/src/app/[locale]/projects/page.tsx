import type { Metadata } from 'next';
import { FeaturedCases } from '@/components/pages/FeaturedCases';
import { ProjectIndex } from '@/components/pages/ProjectsParts';
import { getProjects } from '@/lib/api/content';
import { orderProjects } from '@/lib/content/project-order';
import { projectsFor } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import {
  cardShareImage,
  profileOrNull,
  resolveLocale,
  siteNameOf,
  type LocaleParams,
} from '@/lib/page-data';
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
    image: cardShareImage(profile, locale),
  });
}

export default async function ProjectsPage(props: Props) {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const { tag } = await props.searchParams;
  const selected = typeof tag === 'string' && tag !== '' ? tag : null;

  const result = await getProjects('/projects');
  const all = result.kind === 'ok' ? projectsFor(result.data, locale) : [];
  const { featured, newestFirst } = orderProjects(all);
  const [leadStart, leadEnd] = t('projects.lead').split('{filter}');
  const leadFilter = t('projects.lead.filter');

  return (
    <div className="page projects" data-testid="projects-page">
      <div className="wrap" data-parity="app">
        <header className="head" data-parity="page-head">
          {all.length > 0 ? (
            <span className="eyebrow">{t('projects.eyebrow', { count: all.length })}</span>
          ) : null}
          <h1>{t('projects.title')}</h1>
          <p>
            {leadStart}
            {all.length > 0 ? <a href="#filters">{leadFilter}</a> : leadFilter}
            {leadEnd}
          </p>
        </header>
        {all.length === 0 ? (
          <p className="fine" data-testid="projects-empty">
            {t('projects.empty')}
          </p>
        ) : (
          <>
            <FeaturedCases locale={locale} projects={featured} />
            <ProjectIndex
              locale={locale}
              projects={newestFirst}
              featured={featured.map((project) => project.slug)}
              labels={{
                allTitle: t('projects.all'),
                otherTitle: t('projects.other'),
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
