import type { ProjectSummary } from '@portfolio/api-client';
import { MediaPlaceholder } from '@/components/pages/MediaPlaceholder';
import type { Locale } from '@/lib/config';
import { cardMetrics, pick } from '@/lib/content/localized';
import { localizedPath } from '@/lib/locale-path';

export interface ProjectCardProps {
  readonly project: ProjectSummary;
  readonly locale: Locale;
  /** True for the first card of a page: its image is not loaded lazily. */
  readonly priority?: boolean;
  /**
   * Whether the card takes the `.reveal` entrance. A block that already sits inside a `.reveal`
   * section passes `false`: nested `.reveal` would blur twice and leave a `filter` behind.
   */
  readonly reveal?: boolean;
}

/** A card of a project: cover (or 16:9 stand-in), title, summary, up to three numbers and tags (PS13). */
export function ProjectCard({
  project,
  locale,
  priority = false,
  reveal = true,
}: ProjectCardProps) {
  const title = pick(project.title, locale);
  if (title === null) {
    return null;
  }
  const summary = pick(project.summary, locale);
  const metrics = cardMetrics(project.metrics, locale);
  const cover = project.cover;
  return (
    <article
      className={reveal ? 'project-card reveal' : 'project-card'}
      data-testid={`project-card-${project.slug}`}
    >
      <MediaPlaceholder
        variant="cover"
        priority={priority}
        image={cover ? { publicPath: cover.publicPath, alt: pick(cover.alt, locale) ?? '' } : null}
      />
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
