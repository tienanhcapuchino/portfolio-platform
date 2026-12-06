import type { ProjectSummary } from '@portfolio/api-client';
import type { Locale } from '@/lib/config';
import { cardMetrics, pick } from '@/lib/content/localized';
import { localizedPath } from '@/lib/locale-path';

export interface ProjectCardProps {
  readonly project: ProjectSummary;
  readonly locale: Locale;
  /** True for the first card of a page: its image is not loaded lazily. */
  readonly priority?: boolean;
}

/** A card of a project: cover, title, summary, tags and up to three numbers (PS13). */
export function ProjectCard({ project, locale, priority = false }: ProjectCardProps) {
  const title = pick(project.title, locale);
  if (title === null) {
    return null;
  }
  const summary = pick(project.summary, locale);
  const metrics = cardMetrics(project.metrics, locale);
  const cover = project.cover;
  return (
    <article className="project-card" data-testid={`project-card-${project.slug}`}>
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cover.publicPath}
          alt={pick(cover.alt, locale) ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          width={640}
          height={360}
          className="project-cover"
        />
      ) : null}
      <h3>
        <a
          href={localizedPath(locale, `/projects/${project.slug}`)}
          data-testid={`project-link-${project.slug}`}
        >
          {title}
        </a>
      </h3>
      {summary ? <p>{summary}</p> : null}
      {metrics.length > 0 ? (
        <dl className="metrics">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {project.tags.length > 0 ? (
        <ul className="tags">
          {project.tags.map((tag) => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}
