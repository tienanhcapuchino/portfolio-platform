import type { ProjectDetail, ProjectSummary } from '@portfolio/api-client';
import { scenarioFor } from '../u15/flow-fixtures';
import { render, screen } from '@testing-library/react';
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
  body: L('Context body', 'Nội dung'),
  productionSystemBlock: {
    scale: L('Scale', 'Quy mô'),
    architecture: L('Arch', 'Kiến trúc'),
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
    await show(ProjectsPage(listProps()));

    const page = screen.getByTestId('projects-page');
    const parts = [
      'header.head',
      '.pj-feat',
      'h2.pj-all',
      'nav.tag-filter',
      'ul.index',
      '.fine',
    ].map((selector) => page.querySelector(selector));
    expect(parts.every((part) => part !== null)).toBe(true);
    parts.slice(1).forEach((part, index) => {
      expect(
        parts[index]!.compareDocumentPosition(part!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Projects');
    expect(page.querySelector('.eyebrow')).toHaveTextContent('2 systems');
    expect(page.querySelectorAll('.index > li')).toHaveLength(2);
    expect(screen.getByTestId('projects-count')).toHaveTextContent('Showing 2 of 2 systems');
  });

  it('shows the featured cases with the place and two numbers, and a link to each', async () => {
    content.getProjects.mockResolvedValue(
      ok([
        {
          ...summary('a'),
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
    expect(features.querySelectorAll('article')).toHaveLength(1);
    expect(features).toHaveTextContent('Công ty');
    expect(features).toHaveTextContent('RPS: 1200 · Nút: 9');
    expect(features).not.toHaveTextContent('Ba');
    expect(screen.getByTestId('project-feature-link-a')).toHaveAttribute('href', '/vi/projects/a');
    expect(screen.getByTestId('project-feature-link-a')).toHaveTextContent('Đọc case study');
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

    const row = screen.getByTestId('project-row-a');
    expect(row).toHaveTextContent('03/2026');
    expect(row).toHaveTextContent('Project a');
    expect(row).toHaveTextContent('Company');
    expect(row).toHaveTextContent('RPS: 1200');
    expect(screen.getByTestId('project-link-a')).toHaveAttribute('href', '/projects/a');
  });

  it('filters the rows by tag and counts them, and keeps the featured cases above', async () => {
    content.getProjects.mockResolvedValue(ok([summary('a', ['dotnet']), summary('b', ['react'])]));
    await show(ProjectsPage(listProps('en', 'react')));

    expect(screen.queryByTestId('project-row-a')).toBeNull();
    expect(screen.getByTestId('project-row-b')).toBeInTheDocument();
    expect(screen.getByTestId('projects-count')).toHaveTextContent('Showing 1 of 2 systems');
    expect(screen.getByTestId('projects-featured')).toBeInTheDocument();
  });

  it('says there are no projects in the quiet style, and keeps the title', async () => {
    content.getProjects.mockResolvedValue(ok([]));
    await show(ProjectsPage(listProps()));

    const empty = screen.getByTestId('projects-empty');
    expect(empty).toHaveClass('muted');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByTestId('tag-filter')).toBeNull();
    expect(document.querySelector('ul.index')).toBeNull();
  });

  it('keeps the title and the filter when the tag matches nothing, with a way out', async () => {
    await show(ProjectsPage(listProps('en', 'nothing')));

    expect(screen.getByTestId('projects-none')).toHaveClass('muted');
    expect(screen.getByTestId('tag-filter')).toBeInTheDocument();
    expect(screen.getByTestId('tag-all')).toHaveAttribute('href', '/projects');
    expect(document.querySelector('ul.index')).toBeNull();
  });

  it('treats an API failure like an empty list', async () => {
    content.getProjects.mockResolvedValue({ kind: 'not-found' });
    await show(ProjectsPage(listProps('vi')));

    expect(screen.getByTestId('projects-empty')).toBeInTheDocument();
  });
});

describe('project detail page (FR2.2, FR6.1)', () => {
  const props = (locale = 'en') => params(locale, { slug: 'alpha' });

  it('starts with the breadcrumb: home, the list, and the name of the project', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props('en')));

    const page = screen.getByTestId('project-page');
    const crumbs = screen.getByTestId('project-crumbs');
    expect(page.firstElementChild).toBe(crumbs);
    expect(crumbs).toHaveAttribute('aria-label', 'You are here');
    expect(screen.getByTestId('crumb-home')).toHaveAttribute('href', '/');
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

    expect(screen.getByTestId('crumb-home')).toHaveAttribute('href', '/vi');
    expect(screen.getByTestId('crumb-home')).toHaveTextContent('Trang chủ');
    expect(screen.getByTestId('project-back')).toHaveAttribute('href', '/vi/projects');
    expect(screen.getByTestId('project-back')).toHaveTextContent('Dự án');
  });

  it('puts the place above the name, and the cover with its caption beside it', async () => {
    content.getProject.mockResolvedValue(
      ok(detail({ place: L('Company', 'Công ty'), period: { start: '2025-01', end: null } })),
    );
    await show(ProjectPage(props()));

    const head = screen.getByTestId('project-page').querySelector('header.pd')!;
    expect(head.querySelector('.eyebrow')).toHaveTextContent('Company');
    expect(head.querySelector('h1')).toHaveTextContent('Project alpha');
    const figure = screen.getByTestId('project-figure');
    expect(figure.querySelector('img.pd-fill')).toHaveAttribute('aria-hidden', 'true');
    expect(figure.querySelector('img.pd-fill')).toHaveAttribute('alt', '');
    expect(figure.querySelector('img.project-cover')).toHaveAttribute('src', '/media/c.png');
    expect(figure.querySelector('figcaption')).toHaveTextContent('Company');
    expect(figure.querySelector('figcaption .m')).toHaveTextContent('01/2025 – Present');
  });

  it('has no caption without a period, and no figure without a cover', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    const { unmount } = await show(ProjectPage(props()));
    expect(screen.getByTestId('project-figure').querySelector('figcaption')).toBeNull();
    unmount();

    content.getProject.mockResolvedValue(ok(detail({ cover: null })));
    await show(ProjectPage(props()));
    expect(screen.queryByTestId('project-figure')).toBeNull();
    expect(screen.getByTestId('project-page').querySelector('header.pd--solo')).not.toBeNull();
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

  it('puts the table of contents beside the text, and the text in a column of its own', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const body = screen.getByTestId('project-page').querySelector('.pbody')!;
    expect(body.children[0]).toBe(screen.getByTestId('project-toc'));
    expect(body.children[1]).toHaveClass('doc');
    expect(body.querySelectorAll('.doc section.reading').length).toBeGreaterThan(0);
  });

  it('leaves out the tag list, the numbers and the cover when there are none', async () => {
    content.getProject.mockResolvedValue(ok(detail({ tags: [], metrics: [], cover: null })));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    expect(page.querySelector('ul.tags')).toBeNull();
    expect(page.querySelector('dl.metrics')).toBeNull();
    expect(page.querySelector('img.project-cover')).toBeNull();
    expect(page.querySelector('.project-links')).toBeNull();
  });

  it('draws the tags, the numbers and the cover when there are some', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    expect(page.querySelectorAll('ul.tags > li')).toHaveLength(2);
    expect(page.querySelector('dl.metrics')).not.toBeNull();
    expect(page.querySelector('img.project-cover')).toHaveAttribute('src', '/media/c.png');
  });

  it('puts every Markdown section in the reading column, and nothing else', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    const page = screen.getByTestId('project-page');
    const reading = Array.from(page.querySelectorAll('section.reading'));
    expect(reading.map((section) => section.id)).toEqual(['context', 'scale', 'architecture']);
    // The block of numbers is not Markdown: it keeps the full width.
    expect(page.querySelector('section[aria-labelledby="metrics-heading"]')).not.toHaveClass(
      'reading',
    );
  });

  it('has no reveal on a long reading page', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));

    expect(screen.getByTestId('project-page').querySelector('.reveal')).toBeNull();
  });

  it('puts the simulation after the first text, with its own place in the table of contents', async () => {
    content.getProject.mockResolvedValue(ok(detail({ flow: scenarioFor('camera-db') })));
    await show(ProjectPage(props()));

    const doc = screen.getByTestId('project-page').querySelector('.doc')!;
    const ids = Array.from(doc.querySelectorAll('section')).map((section) => section.id);
    expect(ids.slice(0, 2)).toEqual(['context', 'flow']);
    expect(screen.getByTestId('flow-player')).toHaveAttribute('data-renderer', 'camera-db');
    expect(screen.getByRole('heading', { name: 'Flow of camera-db' })).toBeInTheDocument();
    const toc = screen.getByTestId('project-toc');
    expect(toc.querySelector('a[href="#flow"]')).toHaveTextContent('Flow of camera-db');
    expect(toc.querySelector('a[href="#how"]')).toHaveTextContent('How I work');
    expect(ids.at(-1)).toBe('how');
    expect(screen.getByTestId('before-after')).toHaveTextContent('Speed');
  });

  it('shows the static caption when the scenario cannot be drawn, and nothing when there is none', async () => {
    content.getProject.mockResolvedValue(
      ok(detail({ flow: { ...scenarioFor('camera-db'), renderer: 'hologram' } })),
    );
    const { unmount } = await show(ProjectPage(props()));
    expect(screen.queryByTestId('flow-player')).toBeNull();
    expect(screen.getByTestId('flow-static')).toHaveTextContent('Caption en');
    unmount();

    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props()));
    expect(screen.queryByTestId('project-flow')).toBeNull();
    expect(screen.queryByTestId('project-how')).toBeNull();
  });

  it('keeps the 404 for a project that does not exist', async () => {
    content.getProject.mockResolvedValue({ kind: 'not-found' });

    await expect(ProjectPage(props())).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
