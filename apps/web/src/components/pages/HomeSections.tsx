import type { CvAvailability, ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { CvAction } from '@/components/pages/CvAction';
import { MediaPlaceholder } from '@/components/pages/MediaPlaceholder';
import { ProjectCard } from '@/components/pages/ProjectCard';
import { features, productionCaseStudySlug, type Locale } from '@/lib/config';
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
      {profile ? (
        <MediaPlaceholder
          variant="avatar"
          name={name}
          fallbackName={siteName}
          image={
            avatar ? { publicPath: avatar.publicPath, alt: pick(avatar.alt, locale) ?? '' } : null
          }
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

export function MetricsStrip({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const metrics = stripMetrics(featuredProjects(projects, locale), locale);
  if (metrics.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="metrics-title" data-testid="metrics-strip">
      <h2 id="metrics-title" className="sr-only">
        {t('home.metrics.title')}
      </h2>
      <dl className="metrics-strip">
        {metrics.map((metric) => (
          <div key={`${metric.slug}-${metric.label}`}>
            <dt>{metric.label}</dt>
            <dd>{metric.value}</dd>
            <dd className="metric-source">
              <a href={localizedPath(locale, `/projects/${metric.slug}`)}>{metric.projectTitle}</a>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Block "this site is a production system" (PS19): text, a simple diagram and a link to the case study. */
export function ProductionSystem({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const slug = productionCaseStudySlug();
  const study = projectsFor(projects, locale).find((project) => project.slug === slug);
  return (
    <section aria-labelledby="production-title" data-testid="production-system">
      <h2 id="production-title">{t('home.production.title')}</h2>
      <p>{t('home.production.body')}</p>
      <svg
        role="img"
        aria-label={t('home.production.diagram')}
        viewBox="0 0 560 80"
        className="diagram"
        focusable="false"
      >
        {['Cloudflare', 'Web', 'API', 'PostgreSQL'].map((name, index) => (
          <g key={name} transform={`translate(${index * 145 + 5} 15)`}>
            <rect
              width="120"
              height="50"
              rx="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text x="60" y="30" textAnchor="middle" fill="currentColor" fontSize="14">
              {name}
            </text>
            {index < 3 ? <path d="M122 25 H143" stroke="currentColor" strokeWidth="2" /> : null}
          </g>
        ))}
      </svg>
      <p className="muted">{t('home.production.uptime')}</p>
      {study ? (
        <a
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
    <section aria-labelledby="featured-title" data-testid="featured-projects">
      <h2 id="featured-title">{t('home.featured.title')}</h2>
      <div className="project-grid">
        {featured.map((project, index) => (
          <ProjectCard
            key={project.slug}
            project={project}
            locale={locale}
            priority={index === 0}
          />
        ))}
      </div>
      <a href={localizedPath(locale, '/projects')} data-testid="all-projects">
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
    <section aria-labelledby="experience-title" data-testid="experience">
      <h2 id="experience-title">{t('home.experience.title')}</h2>
      <ol className="timeline">
        {work.map((item) => (
          <li key={`${item.organization}-${item.startMonth}`}>
            <h3>
              {item.role} · {item.organization}
            </h3>
            <p className="muted">
              {formatMonth(item.startMonth)} -{' '}
              {item.endMonth ? formatMonth(item.endMonth) : t('cv.present')}
            </p>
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
    <section aria-labelledby="skills-title" data-testid="skills">
      <h2 id="skills-title">{t('home.skills.title')}</h2>
      {groups.map((group) => (
        <div key={group.group ?? ''}>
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
