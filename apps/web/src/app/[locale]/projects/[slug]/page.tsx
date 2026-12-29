import { Simulation, parseFlow, staticCaptionOf } from '@portfolio/flow-sim';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Crumbs } from '@/components/layout/Crumbs';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { CaseBody } from '@/components/pages/CaseSection';
import { ProjectToc, RunSimulation } from '@/components/pages/ProjectToc';
import { PicturePair } from '@/components/pictures/ProjectPicture';
import { safeUrl } from '@/components/markdown/safe-url';
import { SiteLink } from '@/components/ui/SiteLink';
import { getProject, getProjects } from '@/lib/api/content';
import { caseSections } from '@/lib/content/case-body';
import { features, type Locale } from '@/lib/config';
import { availableLocales, labelledMetrics, pick, projectsFor } from '@/lib/content/localized';
import { orderProjects } from '@/lib/content/project-order';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { cardShareImage, profileOrNull, resolveLocale, siteNameOf } from '@/lib/page-data';
import { buildMetadata, firstParagraph, tabTitle } from '@/lib/seo';

type Props = { readonly params: Promise<{ readonly locale: string; readonly slug: string }> };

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
    // The cover makes a large card; a project without one shows the card of the site.
    image: project.cover
      ? {
          publicPath: project.cover.publicPath,
          alt: pick(project.cover.alt, locale) ?? title,
          wide: true,
        }
      : cardShareImage(profile, locale),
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

  const place = pick(project.place, locale);
  const summary = pick(project.summary, locale);
  const metrics = labelledMetrics(project.metrics, locale);
  const duration = metrics.find((metric) =>
    /Duration|Period|Thời gian|Khoảng thời gian/.test(metric.label),
  );
  const flow = parseFlow(project.flow, locale, (path) => localizedPath(locale, path));
  const flowCaption = staticCaptionOf(project.flow, locale);
  const loan = flow?.renderer === 'cabinet-stepper';
  const simId = loan ? 'loan' : 'flow';
  const simTitle = flow
    ? (pick(project.flow?.title, locale) ?? (loan ? t('project.loan') : t('project.flow')))
    : t('project.flow');

  // problem, how I work, the simulation, key decisions, what I did, results, then any other part.
  // A text without headings is the summary repeated as the body: beside a simulation it is not a part of its own.
  const parts = caseSections(pick(project.body, locale), t('project.summary')).filter(
    (part) => part.id !== 'summary' || !(flow || flowCaption),
  );
  const order = ['problem', 'how'] as const;
  const early = parts.filter((part) => (order as readonly string[]).includes(part.kind));
  const late = parts.filter((part) => !(order as readonly string[]).includes(part.kind));
  const sections: { id: string; title: string; node: 'sim' | (typeof parts)[number] }[] = [
    ...early.map((part) => ({ id: part.id, title: part.title, node: part })),
    ...(flow || flowCaption ? [{ id: simId, title: simTitle, node: 'sim' as const }] : []),
    ...late.map((part) => ({ id: part.id, title: part.title, node: part })),
  ];
  const others = await otherProjects(slug, locale);
  const repository = project.repositoryUrl ? safeUrl(project.repositoryUrl, 'href') : '';
  const demo = project.demoUrl ? safeUrl(project.demoUrl, 'href') : '';
  const simSection = sections.find((section) => section.node === 'sim');

  return (
    <div className="page project" data-testid="project-page">
      <Crumbs
        locale={locale}
        testId="project-crumbs"
        back={{
          label: t('project.back'),
          href: localizedPath(locale, '/projects'),
          testId: 'project-back',
        }}
        trail={[{ label: title }]}
      />
      <div data-parity="app">
        <div className="pb dk" data-parity="banner">
          <div className="wrap">
            <header className="pd">
              <div>
                {place ? <span className="eyebrow">{place}</span> : null}
                <h1 className={title.length > 55 ? 'lg' : undefined}>{title}</h1>
                {summary ? <p className="lead">{summary}</p> : null}
                {(simSection && flow) || demo ? (
                  <p className="pb-go">
                    {simSection && flow ? (
                      <RunSimulation id={simSection.id}>{t('project.runSim')}</RunSimulation>
                    ) : null}
                    {demo ? (
                      <a
                        className={simSection && flow ? 'btn' : 'btn primary'}
                        href={demo}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="project-demo"
                      >
                        {t('project.demo')} ↗
                      </a>
                    ) : null}
                  </p>
                ) : null}
              </div>
              <figure className="shot pd-cover" data-testid="project-figure">
                <PicturePair project={project} locale={locale} title={title} />
                <figcaption>
                  <span>{place}</span>
                  {duration ? <span className="m">{duration.value}</span> : null}
                </figcaption>
              </figure>
            </header>
            {metrics.length > 0 ? (
              <dl className="pb-m" data-parity="metrics">
                {metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt>{metric.label}</dt>
                    <dd className={metric.value.length > 9 ? 's' : undefined}>{metric.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {project.tags.length > 0 ? (
              <ul className="chips" aria-label={t('project.tech')} data-parity="chips">
                {project.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
        <div className="wrap">
          <div className="pbody">
            <ProjectToc
              label={t('project.tocLabel')}
              items={sections.map((section) => ({ id: section.id, label: section.title }))}
            />
            <div className="doc">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={`sec-${section.id}`}
                  data-parity={`sec-${section.node === 'sim' ? 'flow' : section.id}`}
                >
                  <h2>{section.title}</h2>
                  {section.node === 'sim' ? (
                    flow ? (
                      <Simulation slug={slug} flow={flow} locale={locale} />
                    ) : (
                      <p className="fine">{flowCaption}</p>
                    )
                  ) : (
                    <CaseBody section={section.node} locale={locale} />
                  )}
                </section>
              ))}
              {repository ? (
                <p>
                  <a
                    className="btn"
                    href={repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="project-repo"
                  >
                    {repository.replace(/^https?:\/\//, '')} ↗
                  </a>
                </p>
              ) : null}
              {features().contact ? (
                <p className="write-line" data-testid="project-write">
                  <SiteLink href={localizedPath(locale, '/contact')}>
                    {t('project.similar')}
                  </SiteLink>
                </p>
              ) : null}
              {others ? (
                <nav
                  className="pn"
                  aria-label={t('project.other')}
                  data-testid="project-pn"
                  data-parity="pager"
                >
                  <SiteLink
                    href={localizedPath(locale, `/projects/${others.prev.slug}`)}
                    rel="prev"
                  >
                    <small>{t('project.prev')}</small>
                    {others.prev.title}
                  </SiteLink>
                  <SiteLink
                    href={localizedPath(locale, `/projects/${others.next.slug}`)}
                    rel="next"
                  >
                    <small>{t('project.next')}</small>
                    {others.next.title}
                  </SiteLink>
                </nav>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The project before and the one after this one, in the order of the list page, round the ends; null when there is no other. */
async function otherProjects(slug: string, locale: Locale) {
  const result = await getProjects('/projects/[slug]');
  if (result.kind !== 'ok') {
    return null;
  }
  const list = orderProjects(projectsFor(result.data, locale)).ordered.flatMap((item) => {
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
