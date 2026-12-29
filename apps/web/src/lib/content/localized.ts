import type {
  ExperienceResponse,
  LinkResponse,
  Localized,
  MetricResponse,
  ProjectSummary,
  SkillResponse,
} from '@portfolio/api-client';
import { LOCALES, type Locale } from '@/lib/config';

/**
 * The text of a bilingual value in the language, or null when it has none or only blanks (PS2).
 * It never falls back to the other language inside one block.
 */
export function pick(text: Localized | null | undefined, locale: Locale): string | null {
  const value = text?.[locale];
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

/**
 * The languages an item is published in, from `availableLanguages` of the API (BR2.4, U6): it is what decides whether the other
 * language is offered. An answer without the list (an older API) falls back to the languages whose title has text.
 */
export function availableLocales(item: {
  readonly title: Localized;
  readonly availableLanguages?: readonly string[];
}): Locale[] {
  const listed = item.availableLanguages;
  return LOCALES.filter((language) =>
    listed ? listed.includes(language) : pick(item.title, language) !== null,
  );
}

/** Languages in which the published policy also has a heading. */
export function privacyLocales(page: Parameters<typeof availableLocales>[0]): Locale[] {
  return availableLocales(page).filter((locale) => pick(page.title, locale) !== null);
}

/** An item "has" a language when its title has (PS3). */
export function hasLocale(item: { readonly title: Localized }, locale: Locale): boolean {
  return pick(item.title, locale) !== null;
}

/** The list of a language keeps only the items that have it, in the order of the API (PS5). */
export function projectsFor<T extends { readonly title: Localized }>(
  projects: readonly T[],
  locale: Locale,
): T[] {
  return projects.filter((project) => hasLocale(project, locale));
}

export const FEATURED_LIMIT = 3;
export const METRICS_LIMIT = 3;
/** The numbers strip of the home page shows up to four figures (the card of a project still shows three). */
export const STRIP_LIMIT = 4;

/** The featured projects of the home page: flagged, in the language, the first three (PS13). */
export function featuredProjects(
  projects: readonly ProjectSummary[],
  locale: Locale,
): ProjectSummary[] {
  return projectsFor(projects, locale)
    .filter((project) => project.featured)
    .slice(0, FEATURED_LIMIT);
}

export interface ShownMetric {
  readonly label: string;
  readonly value: string;
  readonly slug: string;
  readonly projectTitle: string;
}

/** The metrics that have a label in the language. */
export function labelledMetrics(
  metrics: readonly MetricResponse[],
  locale: Locale,
): { label: string; value: string }[] {
  const shown: { label: string; value: string }[] = [];
  for (const metric of metrics) {
    const label = pick(metric.label, locale);
    if (label !== null && metric.value.trim() !== '') {
      shown.push({
        label,
        value: locale === 'vi' ? vietnameseThousands(metric.value) : metric.value,
      });
    }
  }
  return shown;
}

/**
 * A value is one text for both languages, written the English way. In Vietnamese its thousands take a dot
 * (`~40,000` → `~40.000`); a decimal, a date and a number that is not grouped by three stay as they are.
 */
function vietnameseThousands(value: string): string {
  return value.replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d|[.,]\d)/g, (number) =>
    number.replaceAll(',', '.'),
  );
}

/** The metrics of the project's card: at most three (PS13). */
export function cardMetrics(
  metrics: readonly MetricResponse[],
  locale: Locale,
): { label: string; value: string }[] {
  return labelledMetrics(metrics, locale).slice(0, METRICS_LIMIT);
}

/** A date range is written with an en dash: `05/2026 - 12/2026` is shown as `05/2026 – 12/2026`. */
export function displayMetricValue(value: string): string {
  return value.replace(/(\d)\s+-\s+(\d)/g, '$1 – $2');
}

/**
 * The strip of real numbers, at most four (PS18). Each featured project gives its first figure, in order; when there is room
 * the second figure of each comes next, and so on. One project with many figures therefore cannot fill the whole strip.
 */
export function stripMetrics(featured: readonly ProjectSummary[], locale: Locale): ShownMetric[] {
  const projects: {
    slug: string;
    projectTitle: string;
    metrics: { label: string; value: string }[];
  }[] = [];
  for (const project of featured) {
    const projectTitle = pick(project.title, locale);
    if (projectTitle !== null) {
      projects.push({
        slug: project.slug,
        projectTitle,
        metrics: labelledMetrics(project.metrics, locale),
      });
    }
  }
  const shown: ShownMetric[] = [];
  const rounds = Math.max(0, ...projects.map((project) => project.metrics.length));
  for (let round = 0; round < rounds && shown.length < STRIP_LIMIT; round += 1) {
    for (const project of projects) {
      const metric = project.metrics[round];
      if (metric !== undefined && shown.length < STRIP_LIMIT) {
        shown.push({
          label: metric.label,
          value: displayMetricValue(metric.value),
          slug: project.slug,
          projectTitle: project.projectTitle,
        });
      }
    }
  }
  return shown;
}

export interface ShownExperience {
  readonly organization: string;
  readonly role: string;
  readonly startMonth: string;
  readonly endMonth: string | null;
  readonly description: string | null;
  readonly achievements: string[];
  /** The entry asks for no dates: the page leaves the period out. */
  readonly hideDates: boolean;
}

/** Entries of one kind in the language; one that misses organization or role in it is left out (PS14). */
export function experiencesOf(
  experiences: readonly ExperienceResponse[],
  kind: 'work' | 'education' | 'freelance',
  locale: Locale,
): ShownExperience[] {
  const shown: ShownExperience[] = [];
  for (const item of experiences) {
    if (item.kind !== kind) {
      continue;
    }
    const organization = pick(item.organization, locale);
    const role = pick(item.role, locale);
    if (organization === null || role === null) {
      continue;
    }
    shown.push({
      organization,
      role,
      hideDates: item.hideDates === true,
      startMonth: item.startMonth,
      endMonth: item.endMonth,
      description: pick(item.description, locale),
      achievements: item.achievements
        .map((achievement) => pick(achievement, locale))
        .filter((text): text is string => text !== null),
    });
  }
  return shown;
}

export interface ShownSkillGroup {
  readonly group: string | null;
  readonly skills: string[];
}

/** Skills grouped in the order the groups first appear; a skill without a name in the language is left out. */
export function skillGroupsOf(skills: readonly SkillResponse[], locale: Locale): ShownSkillGroup[] {
  const groups: { group: string | null; skills: string[] }[] = [];
  for (const skill of skills) {
    const name = pick(skill.name, locale);
    if (name === null) {
      continue;
    }
    const group = pick(skill.group, locale);
    const existing = groups.find((entry) => entry.group === group);
    if (existing) {
      existing.skills.push(name);
    } else {
      groups.push({ group, skills: [name] });
    }
  }
  return groups;
}

export function linkOfKind(links: readonly LinkResponse[], kind: string): LinkResponse | undefined {
  return links.find((link) => link.kind === kind);
}

/** "2020-03" (or "2020-03-01") shown as "03/2020". */
export function formatMonth(value: string | null): string {
  const match = value ? /^(\d{4})-(\d{2})/.exec(value) : null;
  return match ? `${match[2]}/${match[1]}` : (value ?? '');
}

/** A day as a reader writes it, from an ISO time: "25 December 2026", "25 tháng 12, 2026". */
export function formatDay(value: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

/** "02/2025 – 02/2026", or the first month alone for a period without an end. */
export function formatPeriod(period: { start: string; end?: string | null }): string {
  const start = formatMonth(period.start);
  return period.end ? `${start} – ${formatMonth(period.end)}` : start;
}

/**
 * The tags the filter offers: the ones that more than one project carries, the most used first (at most `limit`), so the row of
 * chips stays short. With no shared tag, all of them. A tag that is selected is always kept, so the filter can show it.
 */
export function commonTags(
  projects: readonly ProjectSummary[],
  selected: string | null = null,
  limit = 8,
): string[] {
  const all = distinctTags(projects);
  const count = (tag: string) => projects.filter((project) => project.tags.includes(tag)).length;
  const shared = all
    .filter((tag) => count(tag) > 1)
    .sort((left, right) => count(right) - count(left))
    .slice(0, limit);
  const chosen = shared.length > 0 ? shared : all.slice(0, limit);
  return selected && !chosen.includes(selected) ? [...chosen, selected] : chosen;
}

/** The distinct tags of the projects, in the order they first appear (PS-TagFilter). */
export function distinctTags(projects: readonly ProjectSummary[]): string[] {
  const tags: string[] = [];
  for (const project of projects) {
    for (const tag of project.tags) {
      if (!tags.includes(tag)) {
        tags.push(tag);
      }
    }
  }
  return tags;
}
