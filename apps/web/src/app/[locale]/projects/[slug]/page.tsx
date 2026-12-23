import {
  BeforeAfter,
  FlowPlayer,
  FlowStatic,
  beforeAfterOf,
  parseFlow,
  staticCaptionOf,
} from '@portfolio/flow-sim';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { ProjectCover } from '@/components/pages/ProjectCover';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { safeUrl } from '@/components/markdown/safe-url';
import { getProject, getProjects } from '@/lib/api/content';
import { type Locale } from '@/lib/config';
import { headingInfo, offsetFor, topHeadings } from '@/lib/content/headings';
import {
  availableLocales,
  formatMonth,
  labelledMetrics,
  pick,
  projectsFor,
} from '@/lib/content/localized';
import { translator, type MessageKey } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { avatarShareImage, profileOrNull, resolveLocale, siteNameOf } from '@/lib/page-data';
import { Crumbs } from '@/components/layout/Crumbs';
import { TocNav } from '@/components/pages/TocNav';
import { buildMetadata, firstParagraph, tabTitle } from '@/lib/seo';

type Props = { readonly params: Promise<{ readonly locale: string; readonly slug: string }> };

/** A text with headings of its own, cut where its second heading starts; null when it has fewer than two. */
function splitAtSecondHeading(source: string | null): [string, string] | null {
  if (source === null) {
    return null;
  }
  const heads = [...source.matchAll(/^#{1,2} .+$/gm)];
  const at = heads[1]?.index;
  return at === undefined ? null : [source.slice(0, at).trimEnd(), source.slice(at)];
}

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
  const profile = await profileOrNull('/projects/[slug]');
  return buildMetadata({
    locale,
    path,
    title: tabTitle(title, siteNameOf(profile, locale)),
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
      : avatarShareImage(profile, locale),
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
  const entriesOf = (section: (typeof SECTIONS)[number]) =>
    section.id === 'context' && contextHeadings.length > 0
      ? contextHeadings.map((item) => ({ href: `#${item.id}`, label: item.text }))
      : [{ href: `#${section.id}`, label: t(section.key) }];
  const flowModel = parseFlow(project.flow, locale);
  const flowCaption = staticCaptionOf(project.flow, locale);
  const howRows = beforeAfterOf(project.flow, locale);
  const flowShown = flowModel !== null || flowCaption !== null;
  // The simulation follows the first text (the problem); "how I work" comes last.
  const first = present.filter((section) => section.id === 'context');
  const rest = present.filter((section) => section.id !== 'context');
  // The simulation follows the problem: when the first text has several headings, it goes after the first of them.
  const contextSplit =
    flowShown && contextBare && first.length > 0 ? splitAtSecondHeading(bodies.context) : null;
  const flowEntry = flowShown
    ? [{ href: '#flow', label: flowModel?.title ?? t('project.flow') }]
    : [];
  const firstEntries = first.flatMap(entriesOf);
  const toc: { readonly href: string; readonly label: string }[] = [
    ...(contextSplit
      ? [...firstEntries.slice(0, 1), ...flowEntry, ...firstEntries.slice(1)]
      : [...firstEntries, ...flowEntry]),
    ...rest.flatMap(entriesOf),
    ...(howRows.length > 0 ? [{ href: '#how', label: t('project.how') }] : []),
  ];

  const others = await otherProjects(slug, locale);
  const place = pick(project.place, locale);
  const period = project.period
    ? `${formatMonth(project.period.start)} – ${
        project.period.end ? formatMonth(project.period.end) : t('cv.present')
      }`
    : null;
  const summary = pick(project.summary, locale);

  const renderSection = (
    section: (typeof SECTIONS)[number],
    sourceOverride?: string,
    key: string = section.id,
  ) => {
    const source = sourceOverride ?? bodies[section.id];
    const info = headingInfo(source);
    // A text that opens with its own heading (Problem, Key decisions, ...) is not put under a "Context" heading of the
    // page: its highest heading becomes the h2. Any other text goes under the heading of its section, one level lower.
    const bare = section.id === 'context' && info.startsWithHeading;
    return (
      // `reading`: the narrow reading column of the long Markdown text (44rem).
      <section
        key={key}
        id={key}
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
  };

  return (
    <article className="page project" data-testid="project-page">
      <Crumbs
        locale={locale}
        testId="project-crumbs"
        trail={[
          {
            label: t('project.back'),
            href: localizedPath(locale, '/projects'),
            testId: 'project-back',
          },
          { label: title },
        ]}
      />
      <header className={cover ? 'pd' : 'pd pd--solo'}>
        <div>
          {place ? <span className="eyebrow">{place}</span> : null}
          <h1>{title}</h1>
          {summary ? <p className="lead">{summary}</p> : null}
        </div>
        {cover ? (
          <figure className="pd-cover" data-testid="project-figure">
            <div className="pd-pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="pd-fill" src={cover.publicPath} alt="" aria-hidden="true" />
              <ProjectCover cover={cover} title={title} locale={locale} variant="detail" priority />
            </div>
            {period ? (
              <figcaption>
                <span>{place}</span>
                <span className="m">{period}</span>
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </header>
      {metrics.length > 0 ? (
        <section aria-labelledby="metrics-heading">
          <h2 id="metrics-heading" className="sr-only">
            {t('project.metrics')}
          </h2>
          <dl className="metrics spec">
            {metrics.map((metric) => (
              <div key={metric.label}>
                <dt>{metric.label}</dt>
                <dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
      {project.tags.length > 0 ? (
        <ul className="tags" aria-label={t('project.tech')}>
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
      <div className={toc.length > 0 ? 'pbody' : 'pbody pbody--solo'}>
        {toc.length > 0 ? (
          <TocNav entries={toc} label={t('project.tocLabel')} title={t('project.toc')} />
        ) : null}
        <div className="doc">
          <ProjectLinks
            locale={locale}
            repositoryUrl={project.repositoryUrl}
            demoUrl={project.demoUrl}
          />
          {contextSplit
            ? renderSection(first[0]!, contextSplit[0])
            : first.map((section) => renderSection(section))}
          {flowShown ? (
            <section
              id="flow"
              aria-labelledby="flow-heading"
              className="flow-section"
              data-testid="project-flow"
            >
              <h2 id="flow-heading">{flowModel?.title ?? t('project.flow')}</h2>
              {flowModel ? (
                <FlowPlayer model={flowModel} locale={locale} />
              ) : (
                <FlowStatic caption={flowCaption!} />
              )}
            </section>
          ) : null}
          {contextSplit ? renderSection(first[0]!, contextSplit[1], 'context-more') : null}
          {rest.map((section) => renderSection(section))}
          {howRows.length > 0 ? (
            <section id="how" aria-labelledby="how-heading" data-testid="project-how">
              <h2 id="how-heading">{t('project.how')}</h2>
              <BeforeAfter rows={howRows} locale={locale} />
            </section>
          ) : null}
          {others ? (
            <nav className="pn" aria-label={t('project.other')} data-testid="project-pn">
              <a href={localizedPath(locale, `/projects/${others.prev.slug}`)} rel="prev">
                <small>{t('project.prev')}</small>
                {others.prev.title}
              </a>
              <a href={localizedPath(locale, `/projects/${others.next.slug}`)} rel="next">
                <small>{t('project.next')}</small>
                {others.next.title}
              </a>
            </nav>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/** The project before and the one after this one in the list of the language, round the ends; null when there is no other. */
async function otherProjects(slug: string, locale: Locale) {
  const result = await getProjects('/projects/[slug]');
  if (result.kind !== 'ok') {
    return null;
  }
  const list = projectsFor(result.data, locale).flatMap((item) => {
    const name = pick(item.title, locale);
    return name === null ? [] : [{ slug: item.slug, title: name }];
  });
  const index = list.findIndex((item) => item.slug === slug);
  if (index < 0 || list.length < 2) {
    return null;
  }
  return {
    prev: list[(index + list.length - 1) % list.length]!,
    next: list[(index + 1) % list.length]!,
  };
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
