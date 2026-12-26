import type { ProjectDetail, ProjectSummary } from '@portfolio/api-client';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ApiResult } from '@/lib/api/api-fetch';

const content = vi.hoisted(() => ({
  getProjects: vi.fn(),
  getProject: vi.fn(),
}));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import ProjectsPage from '@/app/[locale]/projects/page';
import ProjectPage from '@/app/[locale]/projects/[slug]/page';

const L = (en: string | null, vi: string | null) => ({ en, vi });
const ok = <T,>(data: T): ApiResult<T> => ({ kind: 'ok', data, stale: false });

const summary = (slug: string, tags: string[] = ['dotnet', 'sql']): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title: L(`Project ${slug}`, `Dự án ${slug}`),
  summary: L('Summary', 'Tóm tắt'),
  tags,
  metrics: [{ label: L('RPS', 'RPS'), value: '1200' }],
  featured: true,
  cover: { publicPath: '/media/c.png', alt: L('cover', 'bìa') },
  availableLanguages: ['en', 'vi'],
});

const detail = (overrides: Partial<ProjectDetail> = {}): ProjectDetail => ({
  ...summary('alpha'),
  body: L(
    '## Problem\n\nWhy it was hard.\n\n## Key decisions\n\n### One\n\nWe chose one.\n\n## Results\n\n- Faster',
    '## Bài toán\n\nVì sao khó.',
  ),
  productionSystemBlock: {
    scale: L(null, null),
    architecture: L(null, null),
    tradeOffs: L(null, null),
    measuredResults: L(null, null),
  },
  repositoryUrl: null,
  demoUrl: null,
  ...overrides,
});

const params = <E extends Record<string, string> = Record<never, string>>(
  locale: string,
  extra?: E,
) => ({ params: Promise.resolve({ locale, ...extra } as { locale: string } & E) });
const listProps = (locale = 'en', tag?: string) => ({
  ...params(locale),
  searchParams: Promise.resolve({ tag }),
});
const show = async (element: Promise<React.ReactElement>) => render(await element);

beforeEach(() => {
  vi.clearAllMocks();
  content.getProjects.mockResolvedValue(ok([summary('a'), summary('b')]));
});

describe('project list page (FR2.1, FR6.1)', () => {
  it('draws the head, the featured cases, the filter and the rows, in that order', async () => {
    content.getProjects.mockResolvedValue(
      ok([{ ...summary('a'), showcase: { homeCaseOrder: 1 } }, summary('b')]),
    );
    await show(ProjectsPage(listProps()));

    const page = screen.getByTestId('projects-page');
    const parts = ['header.head', '.pj-feat', 'h2.pj-all', '.filters', '.index', '.fine'].map(
      (selector) => page.querySelector(selector),
    );
    expect(parts.every((part) => part !== null)).toBe(true);
    parts.slice(1).forEach((part, index) => {
      expect(
        parts[index]!.compareDocumentPosition(part!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Projects');
    expect(page.querySelector('.eyebrow')).toHaveTextContent('2 systems');
    expect(page.querySelectorAll('.index > a.irow')).toHaveLength(2);
    expect(screen.getByTestId('projects-count')).toHaveTextContent(/^$/);
  });

  it('shows the cases the owner placed on the home page with the place and two numbers, and a link to each', async () => {
    content.getProjects.mockResolvedValue(
      ok([
        {
          ...summary('a'),
          showcase: { homeCaseOrder: 1 },
          place: L('Company', 'Công ty'),
          metrics: [
            { label: L('RPS', 'RPS'), value: '1200' },
            { label: L('Nodes', 'Nút'), value: '9' },
            { label: L('Third', 'Ba'), value: '3' },
          ],
        },
        { ...summary('b'), featured: false },
      ]),
    );
    await show(ProjectsPage(listProps('vi')));

    const features = screen.getByTestId('projects-featured');
    const cards = features.querySelectorAll('a.pj-card');
    expect(cards).toHaveLength(1);
    expect(features).toHaveTextContent('Công ty');
    expect(features.querySelectorAll('dl.pj-fig > div')).toHaveLength(2);
    expect(features).toHaveTextContent('RPS');
    expect(features).toHaveTextContent('1200');
    expect(features).toHaveTextContent('Nút');
    expect(features).not.toHaveTextContent('Ba');
    expect(screen.getByTestId('project-card-a')).toHaveAttribute('href', '/vi/projects/a');
    expect(screen.getByTestId('project-card-a')).toHaveTextContent('Đọc case study');
  });

  it('leaves out the featured block when the owner placed no case', async () => {
    await show(ProjectsPage(listProps()));

    expect(screen.queryByTestId('projects-featured')).toBeNull();
    expect(screen.getByTestId('project-list')).toBeInTheDocument();
  });

  it('writes a row with the start month, the name, the place and the first number', async () => {
    content.getProjects.mockResolvedValue(
      ok([
        {
          ...summary('a'),
          place: L('Company', 'Công ty'),
          period: { start: '2026-03', end: null },
        },
      ]),
    );
    await show(ProjectsPage(listProps()));

    const row = screen.getByTestId('project-link-a');
    expect(row).toHaveClass('irow');
    expect(row).toHaveTextContent('03/2026');
    expect(row).toHaveTextContent('Project a');
    expect(row).toHaveTextContent('Company');
    expect(row).toHaveTextContent('RPS: 1200');
    expect(row).toHaveAttribute('href', '/projects/a');
  });

  it('writes both ends of the period in a row when the project has an end', async () => {
    content.getProjects.mockResolvedValue(
      ok([{ ...summary('a'), period: { start: '2025-02', end: '2026-02' } }]),
    );
    await show(ProjectsPage(listProps()));

    expect(screen.getByTestId('project-link-a')).toHaveTextContent('02/2025 – 02/2026');
  });

  it('lists the newest project first, and the one without a period last', async () => {
    content.getProjects.mockResolvedValue(
      ok([
        { ...summary('old'), period: { start: '2024-01', end: null } },
        { ...summary('none') },
        { ...summary('new'), period: { start: '2026-01', end: null } },
      ]),
    );
    await show(ProjectsPage(listProps()));

    const rows = Array.from(document.querySelectorAll('.index > a.irow')).map((row) =>
      row.getAttribute('data-id'),
    );
    expect(rows).toEqual(['new', 'old', 'none']);
  });

  it('opens with the filter of the address and hides the rows that do not carry the tag', async () => {
    content.getProjects.mockResolvedValue(ok([summary('a', ['.NET']), summary('b', ['React'])]));
    await show(ProjectsPage(listProps('en', 'React')));

    expect(screen.getByTestId('tag-React')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('project-link-a')).toHaveStyle({ display: 'none' });
    expect(screen.getByTestId('project-link-b')).not.toHaveStyle({ display: 'none' });
    expect(screen.getByTestId('projects-count')).toHaveTextContent('1 of 2 systems shown');
  });

  it('filters by a button, and the "all" button shows every row again', async () => {
    content.getProjects.mockResolvedValue(ok([summary('a', ['.NET']), summary('b', ['React'])]));
    await show(ProjectsPage(listProps()));

    fireEvent.click(screen.getByTestId('tag-.NET'));
    expect(screen.getByTestId('project-link-b')).toHaveStyle({ display: 'none' });
    expect(screen.getByTestId('projects-count')).toHaveTextContent('1 of 2 systems shown');

    fireEvent.click(screen.getByTestId('tag-all'));
    expect(screen.getByTestId('project-link-b')).not.toHaveStyle({ display: 'none' });
    expect(screen.getByTestId('projects-count')).toHaveTextContent(/^$/);
  });

  it('shows the count of zero and keeps the filter when no row carries the tag', async () => {
    await show(ProjectsPage(listProps('en', 'Docker')));

    expect(screen.getByTestId('tag-Docker')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('projects-count')).toHaveTextContent('0 of 2 systems shown');
    expect(screen.getByTestId('tag-all')).toBeInTheDocument();
  });

  it('says there are no projects in the quiet style, and keeps the title', async () => {
    content.getProjects.mockResolvedValue(ok([]));
    await show(ProjectsPage(listProps()));

    const empty = screen.getByTestId('projects-empty');
    expect(empty).toHaveClass('fine');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(document.querySelector('.filters')).toBeNull();
    expect(document.querySelector('.index')).toBeNull();
  });

  it('treats an API failure like an empty list', async () => {
    content.getProjects.mockResolvedValue({ kind: 'not-found' });
    await show(ProjectsPage(listProps('vi')));

    expect(screen.getByTestId('projects-empty')).toBeInTheDocument();
  });
});

describe('project detail page (FR2.2, FR6.1)', () => {
  const props = (locale = 'en') => params(locale, { slug: 'alpha' });

  it('starts with the breadcrumb: the way back to the list and the name of the project', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props('en')));

    const page = screen.getByTestId('project-page');
    const crumbs = screen.getByTestId('project-crumbs');
    expect(page.firstElementChild).toBe(crumbs);
    expect(crumbs).toHaveAttribute('aria-label', 'You are here');
    expect(screen.queryByTestId('crumb-home')).not.toBeInTheDocument();
    expect(screen.getByTestId('project-back')).toHaveAttribute('href', '/projects');
    expect(screen.getByTestId('project-back')).toHaveTextContent('Projects');
    const here = crumbs.querySelector('[aria-current="page"]')!;
    expect(here).toHaveTextContent('Project alpha');
    expect(here).toHaveAttribute('title', 'Project alpha');
    expect(crumbs.textContent).not.toMatch(/\b1\b/);
  });

  it('points the breadcrumb to the Vietnamese pages and says it in Vietnamese', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props('vi')));

    expect(screen.queryByTestId('crumb-home')).not.toBeInTheDocument();
    expect(screen.getByTestId('project-back')).toHaveAttribute('href', '/vi/projects');
    expect(screen.getByTestId('project-back')).toHaveTextContent('Dự án');
  });

  it('puts the place above the name, and the cover with its caption beside it', async () => {
    content.getProject.mockResolvedValue(
      ok(
        detail({
          place: L('Company', 'Công ty'),
          metrics: [{ label: L('Duration', 'Thời gian'), value: '8 months' }],
        }),
      ),
    );
    await show(ProjectPage(props()));

    const head = screen.getByTestId('project-page').querySelector('header.pd')!;
    expect(head.querySelector('.eyebrow')).toHaveTextContent('Company');
    expect(head.querySelector('h1')).toHaveTextContent('Project alpha');
    expect(head.querySelector('.lead')).toHaveTextContent('Summary');
    const figure = screen.getByTestId('project-figure');
    expect(figure.querySelector('img.pd-fill')).toHaveAttribute('aria-hidden', 'true');
    expect(figure.querySelector('img.pd-fill')).toHaveAttribute('alt', '');
    expect(figure.querySelector('img[alt="cover"]')).toHaveAttribute('src', '/media/c.png');
    expect(figure.querySelector('figcaption')).toHaveTextContent('Company');
    expect(figure.querySelector('figcaption .m')).toHaveTextContent('8 months');
  });

  it('names the cover after the project when the image has no alt text', async () => {
    content.getProject.mockResolvedValue(
      ok(detail({ cover: { publicPath: '/media/c.png', alt: L(null, null) } })),
    );
    await show(ProjectPage(props()));

    const figure = screen.getByTestId('project-figure');
    expect(figure.querySelector('img[alt="Project alpha"]')).toHaveAttribute('src', '/media/c.png');
  });

  it('draws a picture of its own when there is no cover, and no duration without one', async () => {
    content.getProject.mockResolvedValue(ok(detail({ cover: null })));
    await show(ProjectPage(props()));

    const figure = screen.getByTestId('project-figure');
    expect(figure.querySelector('img')).toBeNull();
    expect(figure.querySelector('.pic svg')).not.toBeNull();
    expect(figure.querySelector('figcaption .m')).toBeNull();
  });

  it('shows the previous and the next project, round the ends, and none for a lone project', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    content.getProjects.mockResolvedValue(ok([summary('x'), summary('alpha'), summary('z')]));
    const { unmount } = await show(ProjectPage(props()));

    const links = screen.getByTestId('project-pn').querySelectorAll('a');
    expect(links[0]).toHaveAttribute('href', '/projects/x');
    expect(links[0]).toHaveTextContent('Previous');
    expect(links[1]).toHaveAttribute('href', '/projects/z');
    expect(links[1]).toHaveTextContent('Project z');
    unmount();

    content.getProjects.mockResolvedValue(ok([summary('alpha')]));
    await show(ProjectPage(props()));
    expect(screen.queryByTestId('project-pn')).toBeNull();
  });

  it('puts the table of contents beside the text, with one entry for each part', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const body = screen.getByTestId('project-page').querySelector('.pbody')!;
    expect(body.children[0]).toBe(screen.getByTestId('project-toc'));
    expect(body.children[1]).toHaveClass('doc');
    const entries = Array.from(screen.getByTestId('project-toc').querySelectorAll('a'));
    expect(entries.map((entry) => entry.textContent)).toEqual([
      'Problem',
      'Key decisions',
      'Results',
    ]);
    expect(entries.map((entry) => entry.getAttribute('href'))).toEqual([
      '#sec-problem',
      '#sec-decisions',
      '#sec-results',
    ]);
  });

  it('leaves out the technology list, the numbers and the picture parts that have no data', async () => {
    content.getProject.mockResolvedValue(ok(detail({ tags: [], metrics: [], cover: null })));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    expect(page.querySelector('ul.chips')).toBeNull();
    expect(page.querySelector('dl.pb-m')).toBeNull();
    expect(page.querySelector('[data-testid="project-repo"]')).toBeNull();
  });

  it('shows the demo button only for a demo link that is safe', async () => {
    content.getProject.mockResolvedValue(ok(detail({ demoUrl: 'https://demo.example.test/x' })));
    const { unmount } = await show(ProjectPage(props()));
    const demo = screen.getByTestId('project-demo');
    expect(demo).toHaveAttribute('href', 'https://demo.example.test/x');
    expect(demo).toHaveAttribute('rel', 'noopener noreferrer');
    expect(demo).toHaveClass('btn', 'primary');
    unmount();

    for (const demoUrl of [null, 'javascript:alert(1)']) {
      content.getProject.mockResolvedValue(ok(detail({ demoUrl })));
      const page = await show(ProjectPage(props()));
      expect(screen.queryByTestId('project-demo')).toBeNull();
      page.unmount();
    }
  });

  it('draws the technology and the numbers when there are some', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    expect(page.querySelectorAll('ul.chips > li')).toHaveLength(2);
    expect(page.querySelector('ul.chips')).toHaveAttribute('aria-label', 'Technology');
    expect(page.querySelectorAll('dl.pb-m > div')).toHaveLength(1);
  });

  it('puts every part of the Markdown in its own section of the text, in order', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    const parts = Array.from(page.querySelectorAll('.doc > section'));
    expect(parts.map((section) => section.id)).toEqual([
      'sec-problem',
      'sec-decisions',
      'sec-results',
    ]);
    expect(parts[0]).toHaveTextContent('Why it was hard.');
    expect(parts[1]!.querySelector('ul.dc li')).toHaveTextContent('We chose one.');
  });

  it('shows a text without headings as one summary part', async () => {
    content.getProject.mockResolvedValue(ok(detail({ body: L('Plain text.', 'Chữ.') })));
    await show(ProjectPage(props()));

    const parts = screen.getByTestId('project-page').querySelectorAll('.doc > section');
    expect(Array.from(parts).map((section) => section.id)).toEqual(['sec-summary']);
    expect(parts[0]).toHaveTextContent('Plain text.');
  });

  it('links the repository only with a safe address, in a new tab', async () => {
    content.getProject.mockResolvedValue(ok(detail({ repositoryUrl: 'https://github.com/x/y' })));
    const { unmount } = await show(ProjectPage(props()));
    const link = screen.getByTestId('project-repo');
    expect(link).toHaveAttribute('href', 'https://github.com/x/y');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
    unmount();

    content.getProject.mockResolvedValue(ok(detail({ repositoryUrl: 'javascript:alert(1)' })));
    await show(ProjectPage(props()));
    expect(screen.queryByTestId('project-repo')).toBeNull();
  });

  it('keeps the 404 for a project that does not exist', async () => {
    content.getProject.mockResolvedValue({ kind: 'not-found' });

    await expect(ProjectPage(props())).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('the list under the featured systems', () => {
  const both = [
    { ...summary('a', ['React']), showcase: { homeCaseOrder: 1 } },
    summary('b', ['React']),
  ];
  const listed = () =>
    Array.from(document.querySelectorAll<HTMLElement>('.index > a.irow'))
      .filter((row) => row.style.display !== 'none')
      .map((row) => row.getAttribute('data-id'));

  beforeEach(() => content.getProjects.mockResolvedValue(ok(both)));

  it('holds only the other systems while no technology is chosen, without a count', async () => {
    await show(ProjectsPage(listProps()));

    expect(screen.getByRole('heading', { level: 2, name: 'Other systems' })).toBeInTheDocument();
    expect(listed()).toEqual(['b']);
    expect(screen.getByTestId('projects-count')).toHaveTextContent(/^$/);
    expect(screen.queryByTestId('crumbs')).not.toBeInTheDocument();
  });

  it('searches every system when a technology is chosen, and says how many it shows', async () => {
    await show(ProjectsPage(listProps()));

    fireEvent.click(screen.getByTestId('tag-React'));

    expect(screen.getByRole('heading', { level: 2, name: 'All systems' })).toBeInTheDocument();
    expect(listed()).toEqual(['a', 'b']);
    expect(screen.getByTestId('projects-count')).toHaveTextContent('2 of 2 systems shown');
  });
});
