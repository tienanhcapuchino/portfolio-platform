import type { ProjectSummary } from '@portfolio/api-client';
import { FlowStill, parseFlow } from '@portfolio/flow-sim';
import { ProjectCover } from '@/components/pages/ProjectCover';
import type { Locale } from '@/lib/config';
import { cardMetrics, formatMonth, pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

/** The three featured cases that come before the filter: where it was done, the name, two numbers, the link. */
export function FeaturedCases({
  locale,
  projects,
}: {
  readonly locale: Locale;
  readonly projects: readonly ProjectSummary[];
}) {
  const t = translator(locale);
  if (projects.length === 0) {
    return null;
  }
  return (
    <div className="pj-feat" data-testid="projects-featured">
      {projects.map((project) => {
        const title = pick(project.title, locale);
        const place = pick(project.place, locale);
        const metrics = cardMetrics(project.metrics, locale).slice(0, 2);
        return (
          <article
            key={project.slug}
            className="pj-card"
            data-testid={`project-card-${project.slug}`}
          >
            {place ? <span className="pj-w">{place}</span> : null}
            <h2>{title}</h2>
            {metrics.length > 0 ? (
              <p className="pj-m">
                {metrics.map((metric, index) => (
                  <span key={metric.label}>
                    {index > 0 ? ' · ' : ''}
                    {metric.label}: <b>{metric.value}</b>
                  </span>
                ))}
              </p>
            ) : null}
            <a
              className="d-link"
              href={localizedPath(locale, `/projects/${project.slug}`)}
              data-testid={`project-feature-link-${project.slug}`}
            >
              {t('projects.read')}
              <span className="sr-only">: {title}</span>
            </a>
          </article>
        );
      })}
    </div>
  );
}

/** One row of the list of all systems: since when (mono), the name, where and the first number, a small picture. */
export function ProjectRow({
  locale,
  project,
}: {
  readonly locale: Locale;
  readonly project: ProjectSummary;
}) {
  const title = pick(project.title, locale);
  if (title === null) {
    return null;
  }
  const place = pick(project.place, locale);
  const first = cardMetrics(project.metrics, locale)[0];
  const since = project.period ? formatMonth(project.period.start) : '';
  const flow = parseFlow(project.flow, locale);
  return (
    <li className="irow-item" data-testid={`project-row-${project.slug}`}>
      <a
        className="irow"
        href={localizedPath(locale, `/projects/${project.slug}`)}
        data-testid={`project-link-${project.slug}`}
      >
        <span className="n" aria-hidden={since === '' ? 'true' : undefined}>
          {since}
        </span>
        <h3>{title}</h3>
        <span className="meta">
          {place ? <span>{place}</span> : null}
          {first ? (
            <span>
              {first.label}: <b>{first.value}</b>
            </span>
          ) : null}
        </span>
        <span className="thumb" aria-hidden="true">
          {flow && !project.cover ? (
            <FlowStill model={flow} locale={locale} />
          ) : (
            <ProjectCover cover={project.cover} title={title} locale={locale} variant="card" />
          )}
        </span>
      </a>
    </li>
  );
}
