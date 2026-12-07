import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { safeUrl } from '@/components/markdown/safe-url';
import { getProject } from '@/lib/api/content';
import { LOCALES, type Locale } from '@/lib/config';
import { labelledMetrics, pick } from '@/lib/content/localized';
import { translator, type MessageKey } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { resolveLocale } from '@/lib/page-data';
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
    available: LOCALES.filter((language) => pick(project.title, language) !== null),
  });
}

export default async function ProjectPage(props: Props) {
  const { locale, slug, project } = await load(props);
  const t = translator(locale);
  const title = pick(project.title, locale);
  if (title === null) {
    const existsInOther = LOCALES.some(
      (language) => language !== locale && pick(project.title, language) !== null,
    );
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
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover.publicPath}
          alt={pick(cover.alt, locale) ?? ''}
          width={960}
          height={540}
          decoding="async"
          className="project-cover"
        />
      ) : null}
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
      {present.length > 1 ? (
        <nav aria-label={t('project.tocLabel')} className="toc" data-testid="project-toc">
          <h2 className="toc-title">{t('project.toc')}</h2>
          <ol>
            {present.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{t(section.key)}</a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
      {present.map((section) => (
        // `reading`: the narrow reading column of the long Markdown text (44rem).
        <section
          key={section.id}
          id={section.id}
          className="reading"
          aria-labelledby={`${section.id}-heading`}
        >
          <h2 id={`${section.id}-heading`}>{t(section.key)}</h2>
          <MarkdownContent source={bodies[section.id]} headingOffset={2} />
        </section>
      ))}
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
