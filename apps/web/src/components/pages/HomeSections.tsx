import type { CvAvailability, ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { CvAction } from '@/components/pages/CvAction';
import { MediaPlaceholder } from '@/components/pages/MediaPlaceholder';
import { ProjectCard } from '@/components/pages/ProjectCard';
import { features, productionCaseStudySlug, statusPageUrl, type Locale } from '@/lib/config';
import {
  experiencesOf,
  featuredProjects,
  formatMonth,
  linkOfKind,
  pick,
  projectsFor,
  skillGroupsOf,
  stripMetrics,
} from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';

export interface HomeData {
  readonly locale: Locale;
  readonly page: ProfilePage;
  readonly projects: readonly ProjectSummary[];
  readonly availability: CvAvailability | null;
}

/**
 * The first block of the home page. The name is the h1; when there is no profile, or the profile
 * has no name in this language, the name of the site takes its place, so the page always has one
 * h1 and it is never empty. The picture is the avatar of the profile or, without one, a circle with
 * the first letter. Lines and buttons without data are left out. The hero has no `.reveal`: it
 * shows at once (LCP).
 */
export function Hero({
  locale,
  page,
  availability,
  siteName,
}: Pick<HomeData, 'locale' | 'page' | 'availability'> & { readonly siteName: string }) {
  const t = translator(locale);
  const profile = page.profile;
  const links = profile?.links ?? [];
  const github = linkOfKind(links, 'github');
  const linkedin = linkOfKind(links, 'linkedin');
  const name = pick(profile?.fullName, locale) ?? siteName;
  const headline = pick(profile?.headline, locale);
  const summary = pick(profile?.summary, locale);
  const avatar = profile?.avatar;
  return (
    <section className="hero" aria-labelledby="hero-title" data-testid="hero">
      {/* No picture, no circle: the name starts the block until the owner chooses an avatar in the admin. */}
      {profile && avatar ? (
        <MediaPlaceholder
          variant="avatar"
          name={name}
          fallbackName={siteName}
          image={{ publicPath: avatar.publicPath, alt: pick(avatar.alt, locale) ?? '' }}
        />
      ) : null}
      <h1 id="hero-title">{name}</h1>
      {headline ? <p className="hero-headline">{headline}</p> : null}
      {summary ? <p className="hero-summary">{summary}</p> : null}
      <div className="hero-actions">
        <CvAction locale={locale} availability={availability} />
        {features().contact ? (
          <a
            className="button button-secondary"
            href={localizedPath(locale, '/contact')}
            data-testid="hero-contact"
          >
            {t('home.hero.contact')}
          </a>
        ) : null}
        {github ? (
          <a
            className="button button-ghost"
            href={github.url}
            rel="noopener noreferrer"
            data-testid="hero-github"
          >
            {github.label ?? t('home.hero.github')}
          </a>
        ) : null}
        {linkedin ? (
          <a
            className="button button-ghost"
            href={linkedin.url}
            rel="noopener noreferrer"
            data-testid="hero-linkedin"
          >
            {linkedin.label ?? t('home.hero.linkedin')}
          </a>
        ) : null}
      </div>
    </section>
  );
}

/** A value longer than this (a date range, for one) is set smaller so it stays on one line. */
const LONG_VALUE = 8;

export function MetricsStrip({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const metrics = stripMetrics(featuredProjects(projects, locale), locale);
  if (metrics.length === 0) {
    return null;
  }
  return (
    <section className="reveal" aria-labelledby="metrics-title" data-testid="metrics-strip">
      <h2 id="metrics-title" className="sr-only">
        {t('home.metrics.title')}
      </h2>
      <dl className="metrics-strip">
        {metrics.map((metric) => (
          <div key={`${metric.slug}-${metric.label}`}>
            <dt>{metric.label}</dt>
            <dd className={metric.value.length > LONG_VALUE ? 'metric-long' : undefined}>
              {metric.value}
            </dd>
            <dd className="metric-source">
              <a href={localizedPath(locale, `/projects/${metric.slug}`)}>{metric.projectTitle}</a>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/**
 * The diagram of the production block, a 2x2 grid in a 300 x 130 box so that the text stays above
 * 11px on a 360px screen (the old single row of 560 units shrank 14px text to about 8px):
 *
 *   Cloudflare -> Web
 *                  |
 *   PostgreSQL <- API
 *
 * Boxes are 120 x 44; the arrows are plain strokes (no markers, so no ids to clash). Colours come
 * from `currentColor`, so the diagram is right in light and dark.
 */
const DIAGRAM_BOXES = [
  { name: 'Cloudflare', x: 10, y: 10 },
  { name: 'Web', x: 170, y: 10 },
  { name: 'API', x: 170, y: 76 },
  { name: 'PostgreSQL', x: 10, y: 76 },
] as const;

const DIAGRAM_ARROWS = [
  // Cloudflare -> Web
  'M130 32 H166 M160 27 L166 32 L160 37',
  // Web -> API (down)
  'M230 54 V72 M225 66 L230 72 L235 66',
  // API -> PostgreSQL (to the left)
  'M170 98 H134 M140 93 L134 98 L140 103',
];

/** Block "this site is a production system" (PS19): text, a simple diagram and a link to the case study. */
export function ProductionSystem({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const slug = productionCaseStudySlug();
  const study = projectsFor(projects, locale).find((project) => project.slug === slug);
  const status = statusPageUrl();
  return (
    <section
      className="production reveal"
      aria-labelledby="production-title"
      data-testid="production-system"
    >
      <h2 id="production-title">
        {/* A static dot, only for decoration: it does not claim that anything is running. */}
        <span className="production-dot" aria-hidden="true" />
        {t('home.production.title')}
      </h2>
      <p>{t('home.production.body')}</p>
      <svg
        role="img"
        aria-label={t('home.production.diagram')}
        viewBox="0 0 300 130"
        className="diagram"
        focusable="false"
      >
        {DIAGRAM_BOXES.map(({ name, x, y }) => (
          <g key={name}>
            <rect
              x={x}
              y={y}
              width="120"
              height="44"
              rx="8"
              fill="var(--pf-card)"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text
              x={x + 60}
              y={y + 27}
              textAnchor="middle"
              fill="currentColor"
              fontSize="15"
              fontWeight="500"
            >
              {name}
            </text>
          </g>
        ))}
        {DIAGRAM_ARROWS.map((path) => (
          <path
            key={path}
            d={path}
            fill="none"
            stroke="var(--pf-primary)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      {/* A link to the real status page, and nothing at all while there is none: no invented figure. */}
      {status ? (
        <p className="muted">
          <a href={status} rel="noopener noreferrer" data-testid="production-status">
            {t('home.production.status')}
          </a>
        </p>
      ) : null}
      {study ? (
        <a
          className="button button-primary"
          href={localizedPath(locale, `/projects/${study.slug}`)}
          data-testid="production-case-study"
        >
          {t('home.production.cta')}
        </a>
      ) : null}
    </section>
  );
}

export function FeaturedProjects({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const featured = featuredProjects(projects, locale);
  if (featured.length === 0) {
    return null;
  }
  return (
    <section className="reveal" aria-labelledby="featured-title" data-testid="featured-projects">
      <h2 id="featured-title">{t('home.featured.title')}</h2>
      {/* The section already has `.reveal`, so the cards do not (nested ones blur twice). The
          block is below the hero, so its first picture is not loaded with priority either. */}
      <div className="project-grid">
        {featured.map((project) => (
          <ProjectCard key={project.slug} project={project} locale={locale} reveal={false} />
        ))}
      </div>
      <a
        className="button button-secondary featured-all"
        href={localizedPath(locale, '/projects')}
        data-testid="all-projects"
      >
        {t('home.featured.all')}
      </a>
    </section>
  );
}

export function ExperienceTimeline({ locale, page }: Pick<HomeData, 'locale' | 'page'>) {
  const t = translator(locale);
  const work = experiencesOf(page.experiences, 'work', locale);
  if (work.length === 0) {
    return null;
  }
  return (
    <section className="reveal" aria-labelledby="experience-title" data-testid="experience">
      <h2 id="experience-title">{t('home.experience.title')}</h2>
      <ol className="timeline">
        {work.map((item) => (
          <li key={`${item.organization}-${item.startMonth}`}>
            <h3>
              {item.role} · {item.organization}
            </h3>
            {item.hideDates ? null : (
              <p className="muted">
                {formatMonth(item.startMonth)} -{' '}
                {item.endMonth ? formatMonth(item.endMonth) : t('cv.present')}
              </p>
            )}
            {item.description ? <p>{item.description}</p> : null}
            {item.achievements.length > 0 ? (
              <ul>
                {item.achievements.map((achievement) => (
                  <li key={achievement}>{achievement}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function SkillGroups({ locale, page }: Pick<HomeData, 'locale' | 'page'>) {
  const t = translator(locale);
  const groups = skillGroupsOf(page.skills, locale);
  if (groups.length === 0) {
    return null;
  }
  return (
    <section className="skills reveal" aria-labelledby="skills-title" data-testid="skills">
      <h2 id="skills-title">{t('home.skills.title')}</h2>
      {groups.map((group) => (
        <div className="skill-group" key={group.group ?? ''}>
          {group.group ? <h3>{group.group}</h3> : null}
          <ul className="tags">
            {group.skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
