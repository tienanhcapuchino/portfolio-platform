'use client';

import type { ProjectSummary } from '@portfolio/api-client';
import { useState, type ReactNode } from 'react';
import { ProjectPicture } from '@/components/pictures/ProjectPicture';
import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { cardMetrics, formatMonth, pick } from '@/lib/content/localized';
import { localizedPath } from '@/lib/locale-path';

/** The filters of the prototype: a fixed list of technologies. */
const FILTERS = [
  '.NET',
  'React',
  'PostgreSQL',
  'RabbitMQ',
  'MQTT',
  'Docker',
  'Kubernetes',
  'Microservices',
];

/** The words of the list, given by the page: the dictionaries of both languages stay out of the script of the browser. */
export interface ProjectIndexLabels {
  readonly filter: string;
  readonly all: string;
  /** With `{shown}` and `{total}`. */
  readonly count: string;
}

/** "All systems": the filter and the list of rows, newest first; a button hides the rows that do not carry its tag. */
export function ProjectIndex({
  locale,
  projects,
  labels,
  initialTag,
}: {
  readonly locale: Locale;
  readonly projects: readonly ProjectSummary[];
  readonly labels: ProjectIndexLabels;
  readonly initialTag: string | null;
}) {
  const [tag, setTag] = useState<string>(
    initialTag && FILTERS.includes(initialTag) ? initialTag : '',
  );
  const shown = projects.filter((project) => tag === '' || project.tags.includes(tag));
  return (
    <>
      <div
        className="filters"
        id="filters"
        data-parity="filters"
        role="group"
        aria-label={labels.filter}
      >
        {['', ...FILTERS].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tag === value}
            data-tag={value}
            data-testid={value === '' ? 'tag-all' : `tag-${value}`}
            onClick={() => setTag(value)}
          >
            {value === '' ? labels.all : value}
          </button>
        ))}
      </div>
      <div className="index" id="plist" data-parity="list" data-testid="project-list">
        {projects.map((project) => (
          <Row
            key={project.slug}
            locale={locale}
            project={project}
            hidden={!(tag === '' || project.tags.includes(tag))}
          />
        ))}
      </div>
      <p
        className="fine"
        id="pcount"
        data-parity="count"
        style={{ marginTop: '1.4rem' }}
        data-testid="projects-count"
        aria-live="polite"
      >
        {labels.count
          .replace('{shown}', String(shown.length))
          .replace('{total}', String(projects.length))}
      </p>
    </>
  );
}

function Row({
  locale,
  project,
  hidden,
}: {
  readonly locale: Locale;
  readonly project: ProjectSummary;
  readonly hidden: boolean;
}): ReactNode {
  const title = pick(project.title, locale);
  if (title === null) {
    return null;
  }
  const place = pick(project.place, locale);
  const first = cardMetrics(project.metrics, locale)[0];
  const since = project.period ? formatMonth(project.period.start) : '';
  return (
    <SiteLink
      className="irow"
      data-id={project.slug}
      href={localizedPath(locale, `/projects/${project.slug}`)}
      style={hidden ? { display: 'none' } : undefined}
      data-testid={`project-link-${project.slug}`}
    >
      <span className="n" aria-hidden="true">
        {since}
      </span>
      <h3>{title}</h3>
      <span className="meta m">
        {place}
        <br />
        {first ? (
          <>
            {first.label}: <b>{first.value}</b>
          </>
        ) : null}
      </span>
      <span className="thumb" aria-hidden="true">
        <ProjectPicture project={project} locale={locale} />
      </span>
    </SiteLink>
  );
}
