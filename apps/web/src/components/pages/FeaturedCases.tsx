import type { ProjectSummary } from '@portfolio/api-client';
import { LeadPicture } from '@/components/pictures/ProjectPicture';
import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { cardMetrics, pick } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

/** The three cases that come before the filter: the whole card is one link (prototype `.pj-feat`). */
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
    <div className="pj-feat" data-testid="projects-featured" data-parity="featured">
      {projects.map((project) => {
        const title = pick(project.title, locale);
        const place = pick(project.place, locale);
        const metrics = cardMetrics(project.metrics, locale).slice(0, 2);
        return (
          <SiteLink
            key={project.slug}
            className="pj-card"
            href={localizedPath(locale, `/projects/${project.slug}`)}
            data-testid={`project-card-${project.slug}`}
          >
            <LeadPicture project={project} locale={locale} />
            <span className="pj-in">
              <span className="pj-w">{place}</span>
              <h2>{title}</h2>
              <dl className="pj-fig">
                {metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt>{metric.label}</dt>
                    <dd>{metric.value}</dd>
                  </div>
                ))}
              </dl>
              <span className="d-link">{t('projects.read')}</span>
            </span>
          </SiteLink>
        );
      })}
    </div>
  );
}
