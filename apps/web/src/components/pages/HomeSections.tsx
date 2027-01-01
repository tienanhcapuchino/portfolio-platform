import type { CvAvailability, ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { CaseFigure, isCaseFigure } from '@/components/home/CaseFigures';
import { HeroStage } from '@/components/home/HeroStage';
import { FIRST_OUT, toolWallSvg } from '@/components/home/wall';
import { AvailabilityLine } from '@/components/pages/AvailabilityLine';
import { CvAction } from '@/components/pages/CvAction';
import { ProjectCover } from '@/components/pages/ProjectCover';
import { SiteLink } from '@/components/ui/SiteLink';
import { currentMonth } from '@/lib/current-month';
import { features, type Locale } from '@/lib/config';
import {
  hobbiesOf,
  otherProjectsOf,
  proofOf,
  statementOf,
  workCasesOf,
  type HobbyIcon,
} from '@/lib/content/home';
import {
  experiencesOf,
  formatMonth,
  formatPeriod,
  pick,
  projectsFor,
  skillGroupsOf,
} from '@/lib/content/localized';
import { translator } from '@/lib/i18n';
import { localizedPath } from '@/lib/locale-path';
import { portraitSrcSet } from '@/lib/media/portrait';

/** The text the owner wrote for the portrait; the bare name is not one, a screen reader would only say the name twice. */
const portraitAlt = (written: string | null, name: string) => (written === name ? null : written);

export interface HomeData {
  readonly locale: Locale;
  readonly page: ProfilePage;
  readonly projects: readonly ProjectSummary[];
  readonly availability: CvAvailability | null;
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

/**
 * The first block of the home page (prototype v7): who, the one sentence that says what the owner does (the h1), the lead and two
 * actions on the left, the tool board on the right and, under both, the line of a loan. The h1 is the statement of the profile;
 * without one the name takes its place, so the page always has one h1.
 */
export function Hero({
  locale,
  page,
  availability,
  siteName,
}: Pick<HomeData, 'locale' | 'page' | 'availability'> & { readonly siteName: string }) {
  const t = translator(locale);
  const profile = page.profile;
  const name = pick(profile?.fullName, locale) ?? siteName;
  const role = pick(profile?.showcase?.heroRoleLine, locale) ?? pick(profile?.headline, locale);
  const availabilityLine = pick(profile?.showcase?.availabilityLine, locale);
  const summary = pick(profile?.summary, locale);
  const avatar = profile?.avatar;
  const intro = (
    <div className="hz-t">
      <div className="w-id">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="w-face"
            src={avatar.publicPath}
            srcSet={portraitSrcSet(avatar.publicPath)}
            alt={portraitAlt(pick(avatar.alt, locale), name) ?? t('home.hero.portrait', { name })}
            // With its size given, the box is kept while the picture loads; without it the words of `alt` set the height.
            width={128}
            height={128}
            data-testid="media-image"
          />
        ) : (
          <span className="ph" aria-hidden="true" data-testid="media-placeholder">
            {initialsOf(name)}
          </span>
        )}
        <div>
          <p className="w-name" data-testid="hero-name">
            {name}
          </p>
          {role ? <p className="w-role">{role}</p> : null}
          <AvailabilityLine text={availabilityLine} />
        </div>
      </div>
      <h1 className="hz-h" id="h-top" data-parity="hero-title">
        {statementOf(profile, locale) ?? name}
      </h1>
      {summary ? (
        <p className="hz-p" data-parity="hero-lead">
          {summary}
        </p>
      ) : null}
      <div className="d-cta" data-parity="hero-cta">
        <CvAction locale={locale} availability={availability} variant="primary" />
        <a className="d-link" href="#s-work" data-testid="hero-see-work">
          {t('home.hero.seeWork')}
        </a>
      </div>
    </div>
  );
  return <HeroStage locale={locale} intro={intro} wall={toolWallSvg(locale, FIRST_OUT)} />;
}

/** The size of each system, straight under the hero; every number opens its project. */
export function ProofBand({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const items = proofOf(projects, locale);
  if (items.length === 0) {
    return null;
  }
  return (
    <section className="pf" aria-labelledby="h-pf" data-parity="proof" data-testid="proof-band">
      <div className="wrap">
        <h2 id="h-pf" className="vh">
          {t('home.proof.title')}
        </h2>
        <ul className="pf-g">
          {items.map((item) => (
            <li key={item.slug}>
              <SiteLink href={localizedPath(locale, `/projects/${item.slug}`)}>
                <b>{item.value}</b>
                <span className="pf-l">{item.label}</span>
                <small>{item.name}</small>
              </SiteLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Three cases, each told by the problem it solved with its own diagram, then the other systems in a plain list. */
export function SelectedWork({ locale, projects }: Pick<HomeData, 'locale' | 'projects'>) {
  const t = translator(locale);
  const cases = workCasesOf(projects, locale);
  const others = otherProjectsOf(projects, locale);
  if (cases.length === 0 && others.length === 0) {
    return null;
  }
  return (
    <section
      className="d-sec wk-sec"
      id="s-work"
      tabIndex={-1}
      aria-labelledby="h-work"
      data-parity="work"
      data-testid="selected-work"
    >
      <div className="wrap">
        <header className="d-head">
          <h2 id="h-work">{t('home.work.title')}</h2>
          <p>{t('home.work.lead')}</p>
        </header>
        {cases.map((item, index) => (
          <article
            className="wk"
            key={item.slug}
            data-parity={`case-${index + 1}`}
            data-testid="work-case"
          >
            <div className="wk-t">
              <h3>{item.title}</h3>
              <div>
                {item.lead ? <p>{item.lead}</p> : null}
                <SiteLink
                  className="d-link"
                  href={localizedPath(locale, `/projects/${item.slug}`)}
                  data-testid="work-case-link"
                >
                  {t('home.work.read')}
                </SiteLink>
              </div>
            </div>
            {isCaseFigure(item.figure) ? (
              <CaseFigure figure={item.figure} locale={locale} />
            ) : (
              <ProjectCover
                cover={item.project.cover}
                title={pick(item.project.title, locale) ?? item.title}
                locale={locale}
                variant="card"
              />
            )}
          </article>
        ))}
        <div className="w-more" data-parity="also-built">
          {others.length > 0 ? (
            <>
              <h3>{t('home.work.also')}</h3>
              <ul className="d-sys" data-testid="also-built">
                {others.map((project) => {
                  const live = project.showcase?.status !== 'done';
                  return (
                    <li key={project.slug}>
                      <SiteLink href={localizedPath(locale, `/projects/${project.slug}`)}>
                        <span className="d-sys-t">{pick(project.title, locale)}</span>
                        <span className="d-sys-w">{pick(project.place, locale)}</span>
                        <span className={`d-sys-s ${live ? 'live' : 'done'}`}>
                          {live ? t('home.work.live') : t('home.work.done')}
                          {project.period ? (
                            <small>
                              {live
                                ? t('home.work.since', { date: formatMonth(project.period.start) })
                                : formatPeriod(project.period)}
                            </small>
                          ) : null}
                        </span>
                        <span className="d-sys-sum">
                          {pick(project.showcase?.oneLiner, locale) ??
                            pick(project.summary, locale)}
                        </span>
                      </SiteLink>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}
          <p className="d-after">
            <SiteLink
              className="btn"
              href={localizedPath(locale, '/projects')}
              data-testid="all-projects"
            >
              {t('home.work.seeAll', { count: projectsFor(projects, locale).length })}
            </SiteLink>
          </p>
        </div>
      </div>
    </section>
  );
}

/* The map of the experience: months before mid-2025 get 34% of the width, the busy part gets the rest (prototype v7). */
const MAP_START = 2022 * 12 + 7;
const MAP_BREAK = 2025 * 12 + 6;
const FIRST_YEAR = 2023;
/* A year this close before the marker of today (in percent of the map) would be printed under its word. */
const UNDER_TODAY = 11;
const UNDER_TODAY_NARROW = 30;

const monthIndex = (year: number, month: number): number => year * 12 + month - 1;

/** The place of a month on the map, in percent. The map ends one month after `last`. */
function mapX(index: number, last: number): number {
  const f =
    index < MAP_BREAK
      ? ((index - MAP_START) / (MAP_BREAK - MAP_START)) * 0.34
      : 0.34 + ((index - MAP_BREAK) / (last + 1 - MAP_BREAK)) * 0.66;
  return f * 100;
}

const percent = (value: number): string => `${value.toFixed(2)}%`;

/**
 * The experience as a route map (a picture of the same list that follows it, so it is hidden from screen readers) and the list of
 * the roles. The bars come from the profile (`showcase.routeMap`, edited in the admin); the map needs no script.
 */
export function ExperienceRoute({ locale, page }: Pick<HomeData, 'locale' | 'page'>) {
  const t = translator(locale);
  const roles = [
    ...experiencesOf(page.experiences, 'work', locale),
    ...experiencesOf(page.experiences, 'freelance', locale),
  ].sort((a, b) => b.startMonth.localeCompare(a.startMonth));
  if (roles.length === 0) {
    return null;
  }
  const bars = page.profile?.showcase?.routeMap ?? [];
  const now = currentMonth();
  const today = monthIndex(now.year, now.month);
  // Work that goes on reaches today; a bar with an end keeps the month that was saved.
  const spans = bars.map((bar) => ({
    bar,
    from: monthIndex(bar.fromYear ?? 2022, bar.fromMonth ?? 1),
    to: bar.now || bar.toYear == null ? today : monthIndex(bar.toYear, bar.toMonth ?? 12),
  }));
  const last = Math.max(today, ...spans.map((span) => span.to));
  const todayX = mapX(today, last);
  const years = Array.from({ length: now.year - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
  const yearClass = (x: number): string => {
    const before = todayX - x;
    return before < UNDER_TODAY ? 'rm-y under' : before < UNDER_TODAY_NARROW ? 'rm-y near' : 'rm-y';
  };
  return (
    <section
      className="d-sec"
      id="s-exp"
      tabIndex={-1}
      aria-labelledby="h-exp"
      data-parity="exp"
      data-testid="experience"
    >
      <div className="wrap d-split">
        <header>
          <h2 id="h-exp">{t('home.exp.title')}</h2>
          <p>{t('home.exp.lead')}</p>
        </header>
        <div>
          {bars.length > 0 ? (
            <figure
              className="rm rv in"
              aria-hidden="true"
              data-parity="route-map"
              data-testid="route-map"
            >
              <div className="rm-tracks">
                <span className="rm-k" style={{ top: 0 }}>
                  {t('home.exp.work')}
                </span>
                <span className="rm-k" style={{ top: 'var(--lane)' }}>
                  {t('home.exp.freelance')}
                </span>
              </div>
              <div className="rm-plot">
                {years.map((year) => {
                  const x = mapX(monthIndex(year, 1), last);
                  return (
                    <span key={year} className={yearClass(x)} style={{ left: percent(x) }}>
                      {year}
                    </span>
                  );
                })}
                <span className="rm-br" style={{ left: '34%' }} />
                {spans.map(({ bar, from, to }, index) => {
                  const label = pick(bar.label, locale);
                  if (label === null) {
                    return null;
                  }
                  const a = percent(mapX(from, last));
                  const b = percent(mapX(to, last));
                  return (
                    <span
                      key={`${label}-${index}`}
                      className={`rm-s ${bar.kind ?? 'ft'}${bar.now ? ' now' : ''}`}
                      style={{
                        ['--at' as string]: mapX(from, last).toFixed(2),
                        left: a,
                        width: `calc(${b} - ${a})`,
                        top: `calc(${bar.lane ?? 0} * var(--lane))`,
                      }}
                    >
                      <b className={bar.end ? 'end' : bar.short ? 'sh' : undefined}>{label}</b>
                    </span>
                  );
                })}
                <span className="rm-today" style={{ left: percent(todayX) }}>
                  <i>{t('home.exp.today')}</i>
                </span>
              </div>
            </figure>
          ) : null}
          <ol className="d-roles" data-parity="roles">
            {roles.map((role) => (
              <li key={`${role.organization}-${role.startMonth}`}>
                <div className="d-rh">
                  <h3>{role.role}</h3>
                  <span className="d-org">{role.organization}</span>
                  {role.hideDates && role.endMonth ? null : (
                    <span className="d-when">
                      {role.hideDates
                        ? t('cv.current')
                        : `${formatMonth(role.startMonth)} – ${role.endMonth ? formatMonth(role.endMonth) : t('home.exp.present')}`}
                    </span>
                  )}
                </div>
                {role.description ? <p>{role.description}</p> : null}
                {role.achievements.length > 0 ? (
                  <ul>
                    {role.achievements.slice(0, 2).map((achievement) => (
                      <li key={achievement}>{achievement}</li>
                    ))}
                  </ul>
                ) : null}
                {role.achievements.length > 2 ? (
                  <details>
                    <summary>{t('home.exp.more', { count: role.achievements.length - 2 })}</summary>
                    <ul>
                      {role.achievements.slice(2).map((achievement) => (
                        <li key={achievement}>{achievement}</li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="d-after">
            <SiteLink className="btn" href={localizedPath(locale, '/cv')}>
              {t('home.exp.fullCv')}
            </SiteLink>
          </p>
        </div>
      </div>
    </section>
  );
}

/* What a skill is also called in the tags of a project (prototype v7). */
const ALIAS: Record<string, readonly string[]> = {
  'C#': ['C#', '.NET', 'ASP.NET Core'],
  'ASP.NET Core': ['ASP.NET Core', '.NET'],
};

/* The prototype lists the systems in the order of its own project array, which is neither by date nor by the API order. */
const SYSTEM_ORDER = [
  'factory-order-integration-server',
  'nvr-camera-alert-platform',
  'pc-quality-check-platform',
  'portfolio-platform',
  'smart-cabinet',
  'nhg-learning-management-cluster',
  'curricula-corporate-learning',
];

function systemRank(slug: string): number {
  const at = SYSTEM_ORDER.indexOf(slug);
  return at < 0 ? SYSTEM_ORDER.length : at;
}

function usedIn(skill: string, projects: readonly ProjectSummary[], locale: Locale): string[] {
  const names = (ALIAS[skill] ?? [skill]).map((name) => name.toLowerCase());
  return [...projectsFor(projects, locale)]
    .sort((a, b) => systemRank(a.slug) - systemRank(b.slug))
    .filter((project) => project.tags.some((tag) => names.includes(tag.trim().toLowerCase())))
    .map(
      (project) =>
        pick(project.showcase?.shortName, locale) ?? pick(project.title, locale) ?? project.slug,
    );
}

/** The skill groups: the label above, each tool with the systems it was used in. */
export function ToolGroups({
  locale,
  page,
  projects,
}: Pick<HomeData, 'locale' | 'page' | 'projects'>) {
  const t = translator(locale);
  const groups = skillGroupsOf(page.skills, locale);
  if (groups.length === 0) {
    return null;
  }
  return (
    <section
      className="d-sec"
      id="s-skills"
      tabIndex={-1}
      aria-labelledby="h-skills"
      data-parity="skills"
      data-testid="skills"
    >
      <div className="wrap d-split">
        <header>
          <h2 id="h-skills">{t('home.tools.title')}</h2>
          <p>{t('home.tools.lead')}</p>
        </header>
        <dl className="x-skills">
          {groups.map((group) => (
            <div key={group.group ?? ''} className="rv in">
              {group.group ? <dt>{group.group}</dt> : null}
              <dd>
                {group.skills.map((skill) => {
                  const used = usedIn(skill, projects, locale);
                  return (
                    <p
                      key={skill}
                      title={
                        used.length > 0
                          ? t('home.tools.usedIn', { projects: used.join(', ') })
                          : undefined
                      }
                    >
                      <b>{skill}</b>
                      {used.length > 0 ? <span>{used.join(', ')}</span> : null}
                    </p>
                  );
                })}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* The icons of the prototype v7, filled; older icons of the closed list are drawn with a stroke. */
const FILLED: Partial<Record<HobbyIcon, string>> = {
  plane:
    'M21 15.5v-2l-8-5V3.8a1.5 1.5 0 0 0-3 0v4.7l-8 5v2l8-2.5v5.2L8 19.8V21l3.5-1 3.5 1v-1.2l-2-1.6V13z',
  shuttle:
    'M12 22a3.5 3.5 0 0 1-3.5-3.5c0-1 .4-1.8 1-2.4L5 4.5 7 3l5 9 5-9 2 1.5-4.5 11.6c.6.6 1 1.4 1 2.4A3.5 3.5 0 0 1 12 22z',
  film: 'M3 9h18v11H3zm0-1.5L19.6 3l.8 2.9L3.8 10.4zM6.5 6.2l2.4 2 2-.6-2.4-2zm5.6-1.5 2.4 2 2-.6-2.4-2z',
  phones:
    'M12 3a9 9 0 0 0-9 9v6a3 3 0 0 0 3 3h2v-8H5v-1a7 7 0 0 1 14 0v1h-3v8h2a3 3 0 0 0 3-3v-6a9 9 0 0 0-9-9z',
  spark: 'M12 2l2.2 6.4L21 9l-5.3 4.1L17.5 20 12 16.2 6.5 20l1.8-6.9L3 9l6.8-.6z',
};

/** What the owner does with the laptop closed: an icon from the closed list and a sentence, as many as the admin has. */
export function OffDuty({ locale, page }: Pick<HomeData, 'locale' | 'page'>) {
  const t = translator(locale);
  const hobbies = hobbiesOf(page.profile?.hobbies, locale);
  if (hobbies.length === 0) {
    return null;
  }
  return (
    <section
      className="d-sec"
      id="s-off"
      tabIndex={-1}
      aria-labelledby="h-off"
      data-parity="off-duty"
      data-testid="off-duty"
    >
      <div className="wrap d-split">
        <header>
          <h2 id="h-off">{t('home.off.title')}</h2>
        </header>
        <ul className="d-off">
          {hobbies.map((hobby) => (
            <li key={`${hobby.icon}-${hobby.text}`}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d={FILLED[hobby.icon] ?? FILLED.spark} />
              </svg>
              <span>{hobby.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The last section, dark: a title, one sentence, the contact action and the CV link, and the slip of lending (prototype v7). */
export function ClosingSection({
  locale,
  availability,
  title,
  text,
}: Pick<HomeData, 'locale' | 'availability'> & {
  readonly title: string | null | undefined;
  readonly text: string | null | undefined;
}) {
  const t = translator(locale);
  return (
    <section
      className="d-end sg dk"
      id="s-borrow"
      tabIndex={-1}
      aria-labelledby="h-end"
      data-parity="end"
      data-testid="closing"
    >
      <div className="wrap sg-g">
        <div>
          <h2 id="h-end">{title?.trim() ? title : t('home.closing.title')}</h2>
          <p>{text?.trim() ? text : t('home.closing.text')}</p>
          <div className="d-cta">
            {features().contact ? (
              <SiteLink
                className="btn primary"
                href={localizedPath(locale, '/contact')}
                data-testid="closing-contact"
              >
                {t('home.closing.contact')}
              </SiteLink>
            ) : null}
            <CvAction
              locale={locale}
              availability={availability}
              variant="link"
              testId="closing-cv"
            />
          </div>
        </div>
        <dl className="sg-slip">
          <div className="sg-top">
            <dt>{t('home.slip.title')}</dt>
            <dd>{t('home.slip.number', { number: '0001' })}</dd>
          </div>
          <div>
            <dt>{t('home.slip.item')}</dt>
            <dd>{t('home.slip.itemValue')}</dd>
          </div>
          <div>
            <dt>{t('home.slip.period')}</dt>
            <dd>{t('home.slip.periodValue')}</dd>
          </div>
          <div>
            <dt>{t('home.slip.condition')}</dt>
            <dd>{t('home.slip.conditionValue')}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
