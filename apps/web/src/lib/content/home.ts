import type {
  ExperienceResponse,
  HobbyResponse,
  ProfileResponse,
  ProjectSummary,
} from '@portfolio/api-client';
import type { Locale } from '@/lib/config';
import { pick, projectsFor } from '@/lib/content/localized';

/** The icons the admin may choose for a hobby: the same closed list as the API (`HobbyIcons`, U15). */
export const HOBBY_ICONS = [
  'wrench',
  'headphones',
  'plane',
  'camera',
  'bike',
  'book',
  'music',
  'coffee',
  'gamepad',
  'mountain',
  'shuttle',
  'film',
  'phones',
  'spark',
] as const;
export type HobbyIcon = (typeof HOBBY_ICONS)[number];

export function isHobbyIcon(value: string): value is HobbyIcon {
  return (HOBBY_ICONS as readonly string[]).includes(value);
}

export interface ShownHobby {
  readonly icon: HobbyIcon;
  readonly text: string;
}

/** The hobbies of the language: an icon the web does not know, or a sentence the language does not have, leaves the entry out. */
export function hobbiesOf(
  hobbies: readonly HobbyResponse[] | null | undefined,
  locale: Locale,
): ShownHobby[] {
  const shown: ShownHobby[] = [];
  for (const hobby of hobbies ?? []) {
    const text = pick(hobby.text, locale);
    if (text !== null && isHobbyIcon(hobby.icon)) {
      shown.push({ icon: hobby.icon, text });
    }
  }
  return shown;
}

export interface WorkCase {
  readonly slug: string;
  /** The title of the problem the project solved; the project title when the owner wrote none. */
  readonly title: string;
  /** Two or three sentences; the summary of the project when the owner wrote none. */
  readonly lead: string;
  /** The diagram of the case (`mqtt`, `nvr`, `factory`), or null: the cover image of the project takes its place. */
  readonly figure: string | null;
  readonly project: ProjectSummary;
}

/** The cases of the home page: the projects the owner placed 1 to 3 (`showcase.homeCaseOrder`), in that order (U15, v7). */
export function workCasesOf(projects: readonly ProjectSummary[], locale: Locale): WorkCase[] {
  const cases: WorkCase[] = [];
  const placed = projectsFor(projects, locale)
    .filter((project) => typeof project.showcase?.homeCaseOrder === 'number')
    .sort((a, b) => (a.showcase?.homeCaseOrder ?? 0) - (b.showcase?.homeCaseOrder ?? 0));
  for (const project of placed.slice(0, 3)) {
    const name = pick(project.title, locale);
    if (name === null) {
      continue;
    }
    cases.push({
      slug: project.slug,
      title: pick(project.caseTitle, locale) ?? name,
      lead: pick(project.caseLead, locale) ?? pick(project.summary, locale) ?? '',
      figure: project.showcase?.caseFigure ?? null,
      project,
    });
  }
  return cases;
}

/** The projects of the language that are not one of the cases above: the "Also built" list, newest first. */
export function otherProjectsOf(
  projects: readonly ProjectSummary[],
  locale: Locale,
): ProjectSummary[] {
  const told = new Set(workCasesOf(projects, locale).map((item) => item.slug));
  return projectsFor(projects, locale)
    .filter((project) => !told.has(project.slug))
    .sort((a, b) => (b.period?.start ?? '').localeCompare(a.period?.start ?? ''));
}

export interface ProofItem {
  readonly slug: string;
  readonly value: string;
  readonly label: string;
  readonly name: string;
}

/** A number as the language writes it: the stored `5,070` is `5.070` in Vietnamese. */
export function localNumber(value: string, locale: Locale): string {
  return locale === 'vi' && /^\d{1,3}(,\d{3})+$/.test(value) ? value.replaceAll(',', '.') : value;
}

/** The figures of the band under the hero, in the order the owner gave them (`showcase.proof.order`). */
export function proofOf(projects: readonly ProjectSummary[], locale: Locale): ProofItem[] {
  const items: { order: number; item: ProofItem }[] = [];
  for (const project of projectsFor(projects, locale)) {
    const proof = project.showcase?.proof;
    const label = pick(proof?.label, locale);
    const name = pick(proof?.name, locale);
    if (proof?.value && label !== null && name !== null) {
      items.push({
        order: proof.order ?? 0,
        item: { slug: project.slug, value: localNumber(proof.value, locale), label, name },
      });
    }
  }
  return items.sort((a, b) => a.order - b.order).map((entry) => entry.item);
}

/** The names of the projects whose tags include the skill (compared without case), for the tooltip of a tool. */
export function projectsUsing(
  skill: string,
  projects: readonly ProjectSummary[],
  locale: Locale,
): string[] {
  const wanted = skill.trim().toLowerCase();
  const names: string[] = [];
  for (const project of projectsFor(projects, locale)) {
    if (project.tags.some((tag) => tag.trim().toLowerCase() === wanted)) {
      const name = pick(project.title, locale);
      if (name !== null) {
        names.push(name);
      }
    }
  }
  return names;
}

/* ---------------------------------------------------------------------------------------------
 * The route map of the experience: one lane per kind of work, a bar per entry, a line for today.
 * Positions are percentages of the width, so the map needs no script and works at any size.
 * ------------------------------------------------------------------------------------------- */

export type RouteKind = 'work' | 'freelance';

export interface RouteSegment {
  readonly key: string;
  readonly kind: RouteKind;
  /** The row of the map, counted from the top. */
  readonly row: number;
  readonly label: string;
  /** Where the bar starts and how wide it is, in percent of the plot. */
  readonly left: number;
  readonly width: number;
  /** The entry has no end: its bar reaches the line of today. */
  readonly ongoing: boolean;
}

export interface RouteMap {
  readonly rows: number;
  /** The first row of each kind that has entries, to label the lanes. */
  readonly lanes: readonly { readonly kind: RouteKind; readonly row: number }[];
  readonly years: readonly { readonly year: number; readonly left: number }[];
  readonly segments: readonly RouteSegment[];
  /** The line of today, in percent of the plot. */
  readonly today: number;
}

/** A month as a number: `2026-04-01` is `2026 * 12 + 3`. */
export function monthIndex(value: string): number | null {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) {
    return null;
  }
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? Number(match[1]) * 12 + month - 1 : null;
}

const ROUTE_KINDS: readonly RouteKind[] = ['work', 'freelance'];

/**
 * The map of the entries of kind work and freelance that show their dates. The range runs from the first start to
 * the end of the current month (or the last end, if later); the end month itself counts, so a one-month entry has width.
 * Within a kind, entries that overlap in time go on rows of their own. Null when there is nothing to draw.
 */
export function buildRouteMap(
  experiences: readonly ExperienceResponse[],
  locale: Locale,
  now: Date,
): RouteMap | null {
  const today = now.getUTCFullYear() * 12 + now.getUTCMonth();
  const entries: {
    key: string;
    kind: RouteKind;
    label: string;
    start: number;
    end: number;
    ongoing: boolean;
  }[] = [];
  for (const item of experiences) {
    if ((item.kind !== 'work' && item.kind !== 'freelance') || item.hideDates === true) {
      continue;
    }
    const start = monthIndex(item.startMonth);
    const label = pick(item.organization, locale);
    if (start === null || label === null) {
      continue;
    }
    const last = item.endMonth === null ? null : monthIndex(item.endMonth);
    const ongoing = last === null;
    entries.push({
      key: `${item.kind}-${item.startMonth}-${label}`,
      kind: item.kind,
      label,
      start,
      end: (last ?? today) + 1,
      ongoing,
    });
  }
  if (entries.length === 0) {
    return null;
  }
  const first = Math.min(...entries.map((entry) => entry.start));
  const finish = Math.max(today + 1, ...entries.map((entry) => entry.end));
  const span = Math.max(1, finish - first);
  const percent = (month: number) => Math.round(((month - first) / span) * 10_000) / 100;

  const segments: RouteSegment[] = [];
  const lanes: { kind: RouteKind; row: number }[] = [];
  let row = 0;
  for (const kind of ROUTE_KINDS) {
    const ofKind = entries.filter((entry) => entry.kind === kind).sort((a, b) => a.start - b.start);
    if (ofKind.length === 0) {
      continue;
    }
    lanes.push({ kind, row });
    const ends: number[] = [];
    for (const entry of ofKind) {
      let lane = ends.findIndex((end) => end <= entry.start);
      if (lane === -1) {
        lane = ends.length;
        ends.push(entry.end);
      } else {
        ends[lane] = entry.end;
      }
      segments.push({
        key: entry.key,
        kind,
        row: row + lane,
        label: entry.label,
        left: percent(entry.start),
        width: Math.max(1, percent(entry.end) - percent(entry.start)),
        ongoing: entry.ongoing,
      });
    }
    row += ends.length;
  }

  const years: { year: number; left: number }[] = [];
  for (let year = Math.floor(first / 12) + 1; year * 12 < finish; year += 1) {
    years.push({ year, left: percent(year * 12) });
  }
  return { rows: row, lanes, years, segments, today: percent(today + 1) };
}

/** The profile of the page as the home needs it: statement, hobbies and links, with the old API answer that has none. */
export function statementOf(
  profile: ProfileResponse | null | undefined,
  locale: Locale,
): string | null {
  return pick(profile?.statement, locale);
}
