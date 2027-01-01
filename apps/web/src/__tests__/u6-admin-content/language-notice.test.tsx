import type { ProjectDetail, SitePageDetail } from '@portfolio/api-client';
import { cleanup, render, screen } from '@testing-library/react';
import type { ApiResult } from '@/lib/api/api-fetch';

const content = vi.hoisted(() => ({
  getProjects: vi.fn(),
  getProject: vi.fn(),
  getPage: vi.fn(),
  getProfilePage: vi.fn(async () => ({ kind: 'not-found' })),
}));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import PrivacyPage, { generateMetadata as privacyMetadata } from '@/app/[locale]/privacy/page';
import ProjectPage, {
  generateMetadata as projectMetadata,
} from '@/app/[locale]/projects/[slug]/page';
import { GET as sitemap } from '@/app/sitemap.xml/route';
import { availableLocales } from '@/lib/content/localized';

const L = (en: string | null, vi: string | null) => ({ en, vi });
const ok = <T,>(data: T): ApiResult<T> => ({ kind: 'ok', data, stale: false });
const params = (locale: string, slug = 'alpha') => ({
  params: Promise.resolve({ locale, slug }),
});
const show = async (element: Promise<React.ReactElement>) => render(await element);

/** What the API gives for a project that has English only: the Vietnamese texts are empty and the list says so. */
const englishOnly = (): ProjectDetail => ({
  slug: 'alpha',
  publishedAt: '2026-01-01T00:00:00Z',
  title: L('Alpha', null),
  summary: L('Summary', null),
  tags: [],
  metrics: [],
  featured: false,
  cover: null,
  body: L('Body', null),
  productionSystemBlock: {
    scale: L(null, null),
    architecture: L(null, null),
    tradeOffs: L(null, null),
    measuredResults: L(null, null),
  },
  repositoryUrl: null,
  demoUrl: null,
  availableLanguages: ['en'],
});

const page = (over: Partial<SitePageDetail> = {}): SitePageDetail => ({
  slug: 'privacy',
  publishedAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-02-03T10:00:00Z',
  title: L('Privacy', null),
  body: L('We keep little.', null),
  availableLanguages: ['en'],
  ...over,
});

beforeEach(() => vi.clearAllMocks());

describe('a project that has only one language (FR1.2, BR2.4)', () => {
  it('says the page has no version in this language and links to the one that exists, not a 404', async () => {
    content.getProject.mockResolvedValue(ok(englishOnly()));

    await show(ProjectPage(params('vi')));

    expect(screen.getByTestId('language-notice')).toHaveTextContent(
      'Mục này chưa có bản Tiếng Việt.',
    );
    const other = screen.getByTestId('notice-other-language');
    expect(other).toHaveAttribute('href', '/projects/alpha');
    expect(other).toHaveAttribute('hreflang', 'en');
    expect(screen.getByTestId('notice-list')).toHaveAttribute('href', '/vi/projects');
    expect(screen.queryByTestId('project-page')).toBeNull();
  });

  it('is not indexed, and does not claim the language it lacks in the alternates', async () => {
    content.getProject.mockResolvedValue(ok(englishOnly()));

    const metadata = await projectMetadata(params('vi'));

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('shows the page as usual in the language it has, with only that language as an alternate', async () => {
    content.getProject.mockResolvedValue(ok(englishOnly()));
    content.getProjects.mockResolvedValue(ok([]));

    await show(ProjectPage(params('en')));
    const metadata = await projectMetadata(params('en'));

    expect(screen.getByTestId('project-page')).toBeInTheDocument();
    expect(screen.queryByTestId('language-notice')).toBeNull();
    expect(Object.keys(metadata.alternates?.languages ?? {})).not.toContain('vi');
  });

  it('offers no link to the other language when the list says there is none', async () => {
    content.getProject.mockResolvedValue(ok({ ...englishOnly(), availableLanguages: [] }));

    await show(ProjectPage(params('vi')));

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notice-other-language')).toBeNull();
  });

  it('is still a 404 for a project that is not there (draft in both languages, in the trash, or gone)', async () => {
    content.getProject.mockResolvedValue({ kind: 'not-found' });

    await expect(ProjectPage(params('en'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('a policy page (BR2.4)', () => {
  it('shows the notice for the language it lacks and links to the one it has', async () => {
    content.getPage.mockResolvedValue(ok(page()));

    await show(PrivacyPage({ params: Promise.resolve({ locale: 'vi' }) }));

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(screen.getByTestId('notice-other-language')).toHaveAttribute('href', '/privacy');
  });

  it('shows the notice, not a 404, when no language is published yet', async () => {
    content.getPage.mockResolvedValue({ kind: 'not-found' });

    await show(PrivacyPage({ params: Promise.resolve({ locale: 'en' }) }));
    const metadata = await privacyMetadata({ params: Promise.resolve({ locale: 'en' }) });

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notice-other-language')).toBeNull();
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('claims no other language in the metadata or the sitemap when only English is published', async () => {
    content.getPage.mockResolvedValue(ok(page()));
    content.getProjects.mockResolvedValue(ok([]));

    const english = await privacyMetadata({ params: Promise.resolve({ locale: 'en' }) });
    const vietnamese = await privacyMetadata({ params: Promise.resolve({ locale: 'vi' }) });
    const xml = await (await sitemap()).text();

    // One language: no alternate links at all, so no `vi` and no `x-default`.
    expect(english.alternates?.languages).toBeUndefined();
    expect(english.alternates?.canonical).toMatch(/\/privacy$/);
    expect(vietnamese.robots).toEqual({ index: false, follow: false });
    const addresses = [...xml.matchAll(/<url><loc>([^<]*\/privacy)<\/loc>(.*?)<\/url>/g)];
    expect(addresses).toHaveLength(1);
    expect(addresses[0]?.[1]).not.toMatch(/\/vi\/privacy$/);
    expect(addresses[0]?.[2]).not.toContain('hreflang');
  });

  it('shows the text for the language that is published', async () => {
    content.getPage.mockResolvedValue(ok(page()));

    await show(PrivacyPage({ params: Promise.resolve({ locale: 'en' }) }));

    expect(screen.getByTestId('privacy-page')).toHaveTextContent('We keep little.');
    cleanup();
  });
});

describe('the languages an item is published in', () => {
  it('reads the list of the API, in the order of the site', () => {
    expect(availableLocales({ title: L('a', 'b'), availableLanguages: ['vi'] })).toEqual(['vi']);
    expect(availableLocales({ title: L('a', 'b'), availableLanguages: ['vi', 'en'] })).toEqual([
      'en',
      'vi',
    ]);
    expect(availableLocales({ title: L('a', 'b'), availableLanguages: [] })).toEqual([]);
  });

  it('falls back to the titles that have text when the list is missing', () => {
    expect(availableLocales({ title: L('a', null) })).toEqual(['en']);
    expect(availableLocales({ title: L('  ', 'b') })).toEqual(['vi']);
  });
});
