'use client';

import type { ProjectSummary } from '@portfolio/api-client';
import { useEffect, useState, type ReactNode } from 'react';
import { ProjectPicture } from '@/components/pictures/ProjectPicture';
import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { cardMetrics, formatPeriod, pick } from '@/lib/content/localized';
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

const known = (tag: string | null): string => (tag !== null && FILTERS.includes(tag) ? tag : '');

/** Writes the chosen technology into the address: no new entry of the history, no scroll, no new request. */
function writeTag(tag: string): void {
  const url = new URL(window.location.href);
  if (tag === '') {
    url.searchParams.delete('tag');
  } else {
    url.searchParams.set('tag', tag);
  }
  window.history.replaceState(null, '', url);
}

/**
 * Gives the language link of the header the same filter. It is done from here so that only this page pays for it: the header
 * is in the script of every page, and the home page has no room to spare (NFR: 150 KB).
 */
function pointLanguageSwitch(tag: string): void {
  const link = document.querySelector('a.lang-switch');
  const path = link?.getAttribute('href')?.split('?')[0];
  if (link && path?.endsWith('/projects')) {
    link.setAttribute('href', tag === '' ? path : `${path}?${new URLSearchParams({ tag })}`);
  }
}

/** The words of the list, given by the page: the dictionaries of both languages stay out of the script of the browser. */
export interface ProjectIndexLabels {
  readonly allTitle: string;
  /** The title over the list while the featured systems are told above it. */
  readonly otherTitle: string;
  readonly filter: string;
  readonly all: string;
  /** With `{shown}` and `{total}`. */
  readonly count: string;
}

/**
 * The filter and the list of rows, newest first. With no technology chosen the list holds the systems that are not already told
 * above it (`featured`); a chosen technology searches all of them and says how many it shows.
 */
export function ProjectIndex({
  locale,
  projects,
  featured,
  labels,
  initialTag,
}: {
  readonly locale: Locale;
  readonly projects: readonly ProjectSummary[];
  readonly featured: readonly string[];
  readonly labels: ProjectIndexLabels;
  readonly initialTag: string | null;
}) {
  const [tag, setTag] = useState<string>(known(initialTag));
  // The address wins after a step back or forward, which may bring back a page drawn for another choice, and after the
  // page was asked for again (`projects` is then a new list, as for the menu entry of this very page).
  useEffect(() => {
    const read = () => {
      if (!window.location.pathname.endsWith('/projects')) {
        return;
      }
      const asked = new URLSearchParams(window.location.search).get('tag');
      setTag(known(asked));
      if (asked !== null && known(asked) === '') {
        writeTag('');
      }
    };
    const first = window.setTimeout(read);
    window.addEventListener('popstate', read);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener('popstate', read);
    };
  }, [projects]);
  useEffect(() => pointLanguageSwitch(tag), [tag, locale]);
  const choose = (value: string) => {
    setTag(value);
    writeTag(value);
  };
  const listed = (project: ProjectSummary) =>
    tag === '' ? !featured.includes(project.slug) : project.tags.includes(tag);
  const shown = projects.filter(listed);
  return (
    <>
      {shown.length > 0 || tag !== '' ? (
        <h2 className="pj-all" data-parity="all-title">
          {tag === '' && featured.length > 0 ? labels.otherTitle : labels.allTitle}
        </h2>
      ) : null}
      <div
        className="filters"
        id="filters"
        data-parity="filters"
        role="group"
        aria-label={labels.filter}
        // The words of the lead link here; a group takes the focus only when it can.
        tabIndex={-1}
      >
        {['', ...FILTERS].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={tag === value}
            data-tag={value}
            data-testid={value === '' ? 'tag-all' : `tag-${value}`}
            onClick={() => choose(value)}
          >
            {value === '' ? labels.all : value}
          </button>
        ))}
      </div>
      <div className="index" id="plist" data-parity="list" data-testid="project-list">
        {projects.map((project) => (
          <Row key={project.slug} locale={locale} project={project} hidden={!listed(project)} />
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
        {tag === ''
          ? null
          : labels.count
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
  const period = project.period ? formatPeriod(project.period) : '';
  return (
    <SiteLink
      className="irow"
      data-id={project.slug}
      href={localizedPath(locale, `/projects/${project.slug}`)}
      style={hidden ? { display: 'none' } : undefined}
      data-testid={`project-link-${project.slug}`}
    >
      <span className="n" aria-hidden="true">
        {period}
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
