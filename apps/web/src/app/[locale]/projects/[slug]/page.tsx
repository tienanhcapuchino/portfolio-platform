import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { ProjectCover } from '@/components/pages/ProjectCover';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { safeUrl } from '@/components/markdown/safe-url';
import { getProject } from '@/lib/api/content';
import { type Locale } from '@/lib/config';
import { headingInfo, offsetFor, topHeadings } from '@/lib/content/headings';
import { availableLocales, labelledMetrics, pick } from '@/lib/content/localized';
import { translator, type MessageKey } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { avatarShareImage, profileOrNull, resolveLocale } from '@/lib/page-data';
import { buildMetadata, firstParagraph } from '@/lib/seo';

type Props = { readonly params: Promise<{ readonly locale: string; readonly slug: string }> };

const SECTIONS = [
  { id: 'context', key: 'project.context' },
  { id: 'scale', key: 'project.scale' },
  { id: 'architecture', key: 'project.architecture' },
  { id: 'tradeoffs', key: 'project.tradeoffs' },
  { id: 'results', key: 'project.results' },
] as const satisfies readonly { id: string; key: MessageKey }[];

async function load(props: Props) {
  const locale = await resolveLocale(props);
  const { slug } = await props.params;
  const result = await getProject(slug, '/projects/[slug]');
  if (result.kind === 'not-found') {
    notFound();
  }
  return { locale, slug, project: result.data };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { locale, slug, project } = await load(props);
  const path = `/projects/${slug}`;
  const title = pick(project.title, locale);
  if (title === null) {
    return buildMetadata({
      locale,
      path,
      title: translator(locale)('projects.title'),
      description: translator(locale)('notice.missing', { language: locale }),
      noindex: true,
    });
  }
  return buildMetadata({
    locale,
    path,
    title,
    description:
      pick(project.summary, locale) ?? firstParagraph(pick(project.body, locale)) ?? title,
    available: availableLocales(project),
    // The cover makes a large card; a project without one shows the picture of the profile.
    image: project.cover
      ? {
          publicPath: project.cover.publicPath,
          alt: pick(project.cover.alt, locale) ?? title,
          wide: true,
        }
      : avatarShareImage(await profileOrNull('/projects/[slug]'), locale),
  });
}

export default async function ProjectPage(props: Props) {
  const { locale, slug, project } = await load(props);
  const t = translator(locale);
  const title = pick(project.title, locale);
  if (title === null) {
    const existsInOther = availableLocales(project).some((language) => language !== locale);
    return (
      <div className="page">
        <LanguageNotice
          locale={locale}
          path={`/projects/${slug}`}
          listPath="/projects"
          existsInOther={existsInOther}
        />
      </div>
    );
  }

  const block = project.productionSystemBlock;
  const bodies: Record<(typeof SECTIONS)[number]['id'], string | null> = {
    context: pick(project.body, locale),
    scale: pick(block.scale, locale),
    architecture: pick(block.architecture, locale),
    tradeoffs: pick(block.tradeOffs, locale),
    results: pick(block.measuredResults, locale),
  };
  const present = SECTIONS.filter((section) => bodies[section.id] !== null);
  const metrics = labelledMetrics(project.metrics, locale);
  const cover = project.cover;
  // A text that opens with its own headings (Problem, Key decisions, ...) is listed by them; any other text is one "Context" entry.
  const contextBare = headingInfo(bodies.context).startsWithHeading;
  const contextHeadings = contextBare ? topHeadings(bodies.context) : [];
  const toc: { readonly href: string; readonly label: string }[] = present.flatMap((section) =>
    section.id === 'context' && contextHeadings.length > 0
      ? contextHeadings.map((item) => ({ href: `#${item.id}`, label: item.text }))
      : [{ href: `#${section.id}`, label: t(section.key) }],
  );

  return (
    <article className="page project" data-testid="project-page">
      <a className="back-link" href={localizedPath(locale, '/projects')} data-testid="project-back">
        {t('project.back')}
      </a>
      <h1>{title}</h1>
      {pick(project.summary, locale) ? (
        <p className="lead">{pick(project.summary, locale)}</p>
      ) : null}
      {project.tags.length > 0 ? (
        <ul className="tags">
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
      <ProjectCover cover={cover} title={title} locale={locale} variant="detail" />
      {metrics.length > 0 ? (
        <section aria-labelledby="metrics-heading">
          <h2 id="metrics-heading">{t('project.metrics')}</h2>
          <dl className="metrics">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      <ProjectLinks
        locale={locale}
        repositoryUrl={project.repositoryUrl}
        demoUrl={project.demoUrl}
      />
      {toc.length > 1 ? (
        <nav aria-label={t('project.tocLabel')} className="toc" data-testid="project-toc">
          <h2 className="toc-title">{t('project.toc')}</h2>
          <ol>
            {toc.map((entry) => (
              <li key={entry.href}>
                <a href={entry.href}>{entry.label}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      {present.map((section) => {
        const source = bodies[section.id];
        const info = headingInfo(source);
        // A text that opens with its own heading (Problem, Key decisions, ...) is not put under a "Context" heading of the
        // page: its highest heading becomes the h2. Any other text goes under the heading of its section, one level lower.
        const bare = section.id === 'context' && info.startsWithHeading;
        return (
          // `reading`: the narrow reading column of the long Markdown text (44rem).
          <section
            key={section.id}
            id={section.id}
            className="reading"
            aria-labelledby={bare ? undefined : `${section.id}-heading`}
            aria-label={bare ? t(section.key) : undefined}
          >
            {bare ? null : <h2 id={`${section.id}-heading`}>{t(section.key)}</h2>}
            <MarkdownContent
              source={source}
              headingOffset={offsetFor(info, bare ? 2 : 3)}
              anchors={bare}
            />
          </section>
        );
      })}
    </article>
  );
}

function ProjectLinks({
  locale,
  repositoryUrl,
  demoUrl,
}: {
  readonly locale: Locale;
  readonly repositoryUrl: string | null;
  readonly demoUrl: string | null;
}) {
  const t = translator(locale);
  const repository = repositoryUrl ? safeUrl(repositoryUrl, 'href') : '';
  const demo = demoUrl ? safeUrl(demoUrl, 'href') : '';
  if (!repository && !demo) {
    return null;
  }
  return (
    <p className="project-links">
      {repository ? (
        <a
          className="button button-secondary"
          href={repository}
          rel="noopener noreferrer"
          data-testid="project-repo"
        >
          {t('project.repo')}
        </a>
      ) : null}
      {demo ? (
        <a
          className="button button-secondary"
          href={demo}
          rel="noopener noreferrer"
          data-testid="project-demo"
        >
          {t('project.demo')}
        </a>
      ) : null}
    </p>
  );
}
