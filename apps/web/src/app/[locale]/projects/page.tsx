import type { Metadata } from 'next';
import { ProjectCard } from '@/components/pages/ProjectCard';
import { TagFilter } from '@/components/pages/TagFilter';
import { getProjects } from '@/lib/api/content';
import { distinctTags, projectsFor } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { avatarShareImage, profileOrNull, resolveLocale, type LocaleParams } from '@/lib/page-data';
import { buildMetadata } from '@/lib/seo';

type Props = LocaleParams & {
  readonly searchParams: Promise<{ readonly tag?: string | string[] }>;
};

export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  return buildMetadata({
    locale,
    path: '/projects',
    title: t('seo.projects.title'),
    description: t('seo.projects.description'),
    available: ['en', 'vi'],
    image: avatarShareImage(await profileOrNull('/projects'), locale),
  });
}

export default async function ProjectsPage(props: Props) {
  const locale = await resolveLocale(props);
  const t = translator(locale);
  const { tag } = await props.searchParams;
  const selected = typeof tag === 'string' && tag !== '' ? tag : null;

  const result = await getProjects('/projects');
  const all = result.kind === 'ok' ? projectsFor(result.data, locale) : [];
  const shown = selected ? all.filter((project) => project.tags.includes(selected)) : all;

  return (
    <div className="page" data-testid="projects-page">
      <h1>{t('projects.title')}</h1>
      <TagFilter locale={locale} tags={distinctTags(all)} selected={selected} />
      {all.length === 0 ? (
        <p className="muted" data-testid="projects-empty">
          {t('projects.empty')}
        </p>
      ) : shown.length === 0 ? (
        <p className="muted" data-testid="projects-none">
          {t('projects.filter.none')}
        </p>
      ) : (
        <div className="project-grid">
          {shown.map((project, index) => (
            <ProjectCard
              key={project.slug}
              project={project}
              locale={locale}
              priority={index === 0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
