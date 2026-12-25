import type { ExperienceResponse, HobbyResponse, ProjectSummary } from '@portfolio/api-client';
import {
  buildRouteMap,
  hobbiesOf,
  HOBBY_ICONS,
  monthIndex,
  otherProjectsOf,
  projectsUsing,
  statementOf,
  workCasesOf,
} from '@/lib/content/home';

const L = (en: string | null, vi: string | null) => ({ en, vi });

const project = (slug: string, patch: Partial<ProjectSummary> = {}): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title: L(`Title ${slug}`, `Tiêu đề ${slug}`),
  summary: L('Summary', 'Tóm tắt'),
  tags: [],
  metrics: [],
  featured: false,
  cover: null,
  availableLanguages: ['en', 'vi'],
  ...patch,
});

const job = (
  kind: string,
  org: string,
  start: string,
  end: string | null,
  patch: Partial<ExperienceResponse> = {},
): ExperienceResponse => ({
  kind,
  organization: L(org, org),
  role: L('Role', 'Vai trò'),
  startMonth: start,
  endMonth: end,
  description: L(null, null),
  achievements: [],
  hideDates: false,
  ...patch,
});

describe('the hobbies (U15)', () => {
  it('keeps an icon of the closed list with a sentence in the language, in order', () => {
    const hobbies: HobbyResponse[] = [
      { icon: 'bike', text: L('Cycling', 'Đạp xe') },
      { icon: 'rocket', text: L('Unknown icon', 'Biểu tượng lạ') },
      { icon: 'book', text: L('Reading', null) },
      { icon: 'camera', text: L(' ', 'Ảnh') },
    ];

    expect(hobbiesOf(hobbies, 'en')).toEqual([
      { icon: 'bike', text: 'Cycling' },
      { icon: 'book', text: 'Reading' },
    ]);
    expect(hobbiesOf(hobbies, 'vi')).toEqual([
      { icon: 'bike', text: 'Đạp xe' },
      { icon: 'camera', text: 'Ảnh' },
    ]);
  });

  it('gives nothing for an answer without hobbies, and has the fourteen icons of the API', () => {
    expect(hobbiesOf(undefined, 'en')).toEqual([]);
    expect(hobbiesOf(null, 'vi')).toEqual([]);
    expect(HOBBY_ICONS).toHaveLength(14);
    expect(new Set(HOBBY_ICONS).size).toBe(14);
  });

  it('reads the statement of the language, or null', () => {
    expect(statementOf({ statement: L('One', 'Một') } as never, 'vi')).toBe('Một');
    expect(statementOf({ statement: L('One', null) } as never, 'vi')).toBeNull();
    expect(statementOf(null, 'en')).toBeNull();
  });
});

describe('the cases of the selected work (U15, 4.1)', () => {
  it('tells the featured projects by the problem, and falls back to the title and the summary', () => {
    const cases = workCasesOf(
      [
        project('a', {
          showcase: { homeCaseOrder: 1 },
          caseTitle: L('Why we wrote a broker', 'Vì sao tự viết broker'),
          caseLead: L('Two sentences.', 'Hai câu.'),
        }),
        project('b', { showcase: { homeCaseOrder: 2 } }),
        project('c'),
      ],
      'en',
    );

    expect(cases.map((item) => [item.slug, item.title, item.lead])).toEqual([
      ['a', 'Why we wrote a broker', 'Two sentences.'],
      ['b', 'Title b', 'Summary'],
    ]);
  });

  it('takes the text of the language only, and drops a project that has no title in it', () => {
    const cases = workCasesOf(
      [
        project('a', { showcase: { homeCaseOrder: 1 }, caseTitle: L('English only', null) }),
        project('b', { showcase: { homeCaseOrder: 2 }, title: L('No Vietnamese', null) }),
      ],
      'vi',
    );

    expect(cases.map((item) => [item.slug, item.title])).toEqual([['a', 'Tiêu đề a']]);
  });

  it('shows three cases at most, and lists every other project of the language as "also built"', () => {
    const projects = ['a', 'b', 'c', 'd'].map((slug, i) =>
      project(slug, { showcase: { homeCaseOrder: 1 + i } }),
    );
    projects.push(project('e'), project('f', { title: L('English', null) }));

    expect(workCasesOf(projects, 'en').map((item) => item.slug)).toEqual(['a', 'b', 'c']);
    expect(otherProjectsOf(projects, 'en').map((item) => item.slug)).toEqual(['d', 'e', 'f']);
    expect(otherProjectsOf(projects, 'vi').map((item) => item.slug)).toEqual(['d', 'e']);
  });
});

describe('the tools and the projects that use them', () => {
  it('lists the projects whose tags include the tool, without regard to case', () => {
    const projects = [
      project('a', { tags: ['.NET', 'PostgreSQL'] }),
      project('b', { tags: ['postgresql'] }),
      project('c', { tags: ['React'], title: L('No Vietnamese', null) }),
    ];

    expect(projectsUsing('PostgreSQL', projects, 'en')).toEqual(['Title a', 'Title b']);
    expect(projectsUsing('postgresql', projects, 'vi')).toEqual(['Tiêu đề a', 'Tiêu đề b']);
    expect(projectsUsing('React', projects, 'vi')).toEqual([]);
    expect(projectsUsing('Rust', projects, 'en')).toEqual([]);
  });
});

describe('the months of the route map', () => {
  it('turns a month into a number and refuses what is not a month', () => {
    expect(monthIndex('2026-04-01')).toBe(2026 * 12 + 3);
    expect(monthIndex('2026-04')).toBe(2026 * 12 + 3);
    expect(monthIndex('2026-13-01')).toBeNull();
    expect(monthIndex('April')).toBeNull();
  });
});

describe('the route map of the experience (U15, 4.1)', () => {
  const now = new Date(Date.UTC(2026, 11, 22));

  it('is null when there is nothing to draw', () => {
    expect(buildRouteMap([], 'en', now)).toBeNull();
    expect(
      buildRouteMap([job('education', 'Uni', '2012-09-01', '2016-06-01')], 'en', now),
    ).toBeNull();
    expect(
      buildRouteMap([job('work', 'A', '2020-01-01', null, { hideDates: true })], 'en', now),
    ).toBeNull();
  });

  it('puts work and freelance in lanes of their own, work first', () => {
    const map = buildRouteMap(
      [
        job('freelance', 'Self', '2025-10-01', null),
        job('work', 'AvePoint', '2022-08-01', '2026-03-01'),
        job('work', 'NTQ', '2026-04-01', null),
      ],
      'en',
      now,
    )!;

    expect(map.lanes).toEqual([
      { kind: 'work', row: 0 },
      { kind: 'freelance', row: 1 },
    ]);
    expect(map.rows).toBe(2);
    expect(map.segments.map((segment) => [segment.label, segment.row])).toEqual([
      ['AvePoint', 0],
      ['NTQ', 0],
      ['Self', 1],
    ]);
  });

  it('puts entries that overlap in time of one kind on rows of their own', () => {
    const map = buildRouteMap(
      [
        job('freelance', 'One', '2025-01-01', '2025-12-01'),
        job('freelance', 'Two', '2025-06-01', '2026-02-01'),
        job('freelance', 'Three', '2026-03-01', null),
        job('work', 'Job', '2024-01-01', null),
      ],
      'en',
      now,
    )!;

    const rows = Object.fromEntries(map.segments.map((segment) => [segment.label, segment.row]));
    expect(rows).toEqual({ Job: 0, One: 1, Two: 2, Three: 1 });
    expect(map.rows).toBe(3);
  });

  it('measures from the first start to the end of this month, with the line of today at the right end', () => {
    const map = buildRouteMap(
      [job('work', 'A', '2025-01-01', null), job('work', 'B', '2020-01-01', '2024-12-01')],
      'en',
      now,
    )!;

    const [b, a] = [...map.segments].sort((x, y) => x.left - y.left);
    expect(b.left).toBe(0);
    expect(a.ongoing).toBe(true);
    expect(b.ongoing).toBe(false);
    expect(a.left + a.width).toBeCloseTo(100, 1);
    expect(map.today).toBeCloseTo(100, 1);
    expect(map.years.map((year) => year.year)).toEqual([2021, 2022, 2023, 2024, 2025, 2026]);
    expect(map.years[0].left).toBeGreaterThan(0);
  });

  it('gives a one-month entry a width, and ends an entry at the end month included', () => {
    const map = buildRouteMap(
      [job('work', 'Long', '2020-01-01', null), job('work', 'Short', '2024-05-01', '2024-05-01')],
      'en',
      now,
    )!;

    const short = map.segments.find((segment) => segment.label === 'Short')!;
    expect(short.width).toBeGreaterThan(0);
  });

  it('leaves out an entry without the organization in the language or with a start that is not a month', () => {
    const map = buildRouteMap(
      [
        job('work', 'Kept', '2024-01-01', null),
        job('work', 'x', '2024-01-01', null, { organization: L('Only English', null) }),
        job('work', 'Bad', 'soon', null),
      ],
      'vi',
      now,
    )!;

    expect(map.segments.map((segment) => segment.label)).toEqual(['Kept']);
  });
});
