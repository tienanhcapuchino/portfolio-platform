import type { ProjectDetail, ProjectSummary } from '@portfolio/api-client';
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
  it('draws the grid of cards with the filter above it, after the title', async () => {
    await show(ProjectsPage(listProps()));

    const page = screen.getByTestId('projects-page');
    const parts = ['h1', 'nav.tag-filter', 'div.project-grid'].map((selector) =>
      page.querySelector(selector),
    );
    expect(parts.every((part) => part !== null)).toBe(true);
    expect(page.children[0]).toBe(parts[0]);
    expect(page.children[1]).toBe(parts[1]);
    expect(page.children[2]).toBe(parts[2]);
    expect(page.querySelectorAll('.project-grid article')).toHaveLength(2);
  });

  it('says there are no projects in the quiet style, and keeps the title', async () => {
    content.getProjects.mockResolvedValue(ok([]));
    await show(ProjectsPage(listProps()));

    const empty = screen.getByTestId('projects-empty');
    expect(empty).toHaveClass('muted');
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByTestId('tag-filter')).toBeNull();
    expect(document.querySelector('.project-grid')).toBeNull();
  });

  it('keeps the title and the filter when the tag matches nothing, with a way out', async () => {
    await show(ProjectsPage(listProps('en', 'nothing')));

    expect(screen.getByTestId('projects-none')).toHaveClass('muted');
    expect(screen.getByTestId('tag-filter')).toBeInTheDocument();
    expect(screen.getByTestId('tag-clear')).toHaveAttribute('href', '/projects');
    expect(document.querySelector('.project-grid')).toBeNull();
  });

  it('treats an API failure like an empty list', async () => {
    content.getProjects.mockResolvedValue({ kind: 'not-found' });
    await show(ProjectsPage(listProps('vi')));

    expect(screen.getByTestId('projects-empty')).toBeInTheDocument();
  });
});

describe('project detail page (FR2.2, FR6.1)', () => {
  const props = (locale = 'en') => params(locale, { slug: 'alpha' });

  it('starts with the link back to the list, in the language of the page', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props('en')));

    const page = screen.getByTestId('project-page');
    const back = screen.getByTestId('project-back');
    expect(page.firstElementChild).toBe(back);
    expect(back).toHaveAttribute('href', '/projects');
    expect(back).toHaveClass('back-link');
    expect(back).toHaveTextContent('Projects');
    expect(back.nextElementSibling?.tagName).toBe('H1');
  });

  it('points the link back to the Vietnamese list and says it in Vietnamese', async () => {
    content.getProject.mockResolvedValue(ok(detail()));
    await show(ProjectPage(props('vi')));

    expect(screen.getByTestId('project-back')).toHaveAttribute('href', '/vi/projects');
    expect(screen.getByTestId('project-back')).toHaveTextContent('Dự án');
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

  it('keeps the 404 for a project that does not exist', async () => {
    content.getProject.mockResolvedValue({ kind: 'not-found' });

    await expect(ProjectPage(props())).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
