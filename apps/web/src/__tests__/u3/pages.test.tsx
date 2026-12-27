import type { ProfilePage, ProjectDetail, ProjectSummary } from '@portfolio/api-client';
import { render, screen, within, cleanup } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';
import { ApiUnavailableError, type ApiResult } from '@/lib/api/api-fetch';

const content = vi.hoisted(() => ({
  getProfilePage: vi.fn(),
  getProjects: vi.fn(),
  getProject: vi.fn(),
  getPage: vi.fn(),
  getCvAvailability: vi.fn(),
}));
vi.mock('@/lib/api/content', () => content);
// The look of the site (U11) is read from the API too; these tests draw the pages with the defaults.
vi.mock('@/lib/api/branding', () => ({ getPublicBranding: vi.fn(async () => null) }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
const requestHeaders = vi.hoisted(() => ({ values: new Map<string, string>() }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => requestHeaders.values.get(name) ?? null }),
}));
vi.mock('next/script', () => ({
  default: (props: Record<string, string>) => (
    // eslint-disable-next-line @next/next/no-sync-scripts
    <script data-testid="umami" src={props.src} nonce={props.nonce} />
  ),
}));

import RootLayout, { BOOT_SCRIPT } from '@/app/layout';
import LocaleLayout from '@/app/[locale]/layout';
import HomePage, { generateMetadata as homeMetadata } from '@/app/[locale]/page';
import ProjectsPage, { generateMetadata as projectsMetadata } from '@/app/[locale]/projects/page';
import ProjectPage, {
  generateMetadata as projectMetadata,
} from '@/app/[locale]/projects/[slug]/page';
import CvPage from '@/app/[locale]/cv/page';
import PrivacyPage, { generateMetadata as privacyMetadata } from '@/app/[locale]/privacy/page';
import UnknownPage from '@/app/[locale]/[...rest]/page';
import LocaleNotFound from '@/app/[locale]/not-found';
import RootNotFound from '@/app/not-found';
import LocaleError from '@/app/[locale]/error';
import { GET as sitemap } from '@/app/sitemap.xml/route';
import { warmUp } from '@/lib/startup';
import { register } from '@/instrumentation';
import { profileOrNull, resolveLocale, siteNameOf } from '@/lib/page-data';
import { resetLogger } from '@/lib/logger';

const L = (en: string | null, vi: string | null) => ({ en, vi });
const ok = <T,>(data: T): ApiResult<T> => ({ kind: 'ok', data, stale: false });

const profile: ProfilePage = {
  profile: {
    fullName: L('Tien Anh', 'Tiến Anh'),
    headline: L('Backend engineer', 'Kỹ sư backend'),
    summary: L('I build systems.', 'Tôi xây hệ thống.'),
    links: [
      { kind: 'github', label: null, url: 'https://github.com/x' },
      { kind: 'linkedin', label: 'In', url: 'https://linkedin.com/in/x' },
    ],
    avatar: null,
  },
  experiences: [
    {
      kind: 'work',
      organization: L('Acme', 'Acme'),
      role: L('Lead', 'Trưởng'),
      startMonth: '2020-03',
      endMonth: null,
      description: L('Led', 'Dẫn'),
      achievements: [L('Cut cost', 'Giảm')],
      hideDates: false,
    },
    {
      kind: 'education',
      organization: L('Uni', 'Trường'),
      role: L('BSc', 'Cử nhân'),
      startMonth: '2012-09',
      endMonth: '2016-06',
      description: L(null, null),
      achievements: [],
      hideDates: false,
    },
  ],
  skills: [{ name: L('C#', 'C#'), group: L('Backend', 'Backend') }],
};
const summary = (slug: string, vi: string | null = 'Dự án', featured = true): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title: L(`Project ${slug}`, vi),
  summary: L('Summary', vi && 'Tóm tắt'),
  tags: ['dotnet', 'sql'],
  metrics: [{ label: L('RPS', 'RPS'), value: '1200' }],
  featured,
  // The cases of the home page are the projects the owner placed (`homeCaseOrder`), not the featured ones.
  showcase: featured ? { homeCaseOrder: 1 } : undefined,
  cover: { publicPath: '/media/c.png', alt: L('cover', 'bìa') },
  availableLanguages: vi ? ['en', 'vi'] : ['en'],
});
const detail = (slug: string, vi: string | null = 'Dự án'): ProjectDetail => ({
  ...summary(slug, vi),
  body: L('Context body', 'Nội dung'),
  productionSystemBlock: {
    scale: L('Scale', 'Quy mô'),
    architecture: L('Arch', null),
    tradeOffs: L('Trade', 'Đánh đổi'),
    measuredResults: L('Results', 'Kết quả'),
  },
  repositoryUrl: 'https://github.com/x/y',
  demoUrl: 'javascript:alert(1)',
});

const params = <E extends Record<string, string> = Record<never, string>>(
  locale: string,
  extra?: E,
) => ({
  params: Promise.resolve({ locale, ...extra } as { locale: string } & E),
});
const show = async (element: ReactElement | Promise<ReactElement>) => render(await element);

beforeEach(() => {
  vi.clearAllMocks();
  requestHeaders.values.clear();
  content.getPage.mockResolvedValue({ kind: 'not-found' });
  content.getProfilePage.mockResolvedValue(ok(profile));
  content.getProjects.mockResolvedValue(
    ok([
      summary('portfolio-platform'),
      summary('alpha', 'Dự án', false),
      summary('vi-missing', null),
    ]),
  );
  content.getCvAvailability.mockResolvedValue(ok({ en: true, vi: true }));
});
afterEach(() => vi.unstubAllEnvs());

describe('home page', () => {
  it('shows every section in English', async () => {
    await show(HomePage(params('en')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tien Anh');
    expect(screen.getByTestId('cv-download')).toHaveAttribute('href', '/api/public/cv.pdf?lang=en');
    expect(screen.getByTestId('hero-see-work')).toHaveAttribute('href', '#s-work');
    const cases = screen.getAllByTestId('work-case');
    expect(cases).toHaveLength(2);
    expect(screen.getAllByTestId('work-case-link')[0]).toHaveAttribute(
      'href',
      '/projects/portfolio-platform',
    );
    expect(screen.getByTestId('also-built')).toHaveTextContent('Project alpha');
    expect(screen.getByTestId('experience')).toHaveTextContent('Lead');
    expect(screen.getByTestId('experience')).toHaveTextContent('Acme');
    expect(screen.getByTestId('experience')).toHaveTextContent('03/2020 – Present');
    expect(screen.getByTestId('skills')).toHaveTextContent('C#');
    expect(screen.getByTestId('closing')).toBeInTheDocument();
    expect(screen.queryByTestId('closing-contact')).toBeNull();
  });

  it('shows the Vietnamese text, links with the prefix, and no card of a project without Vietnamese', async () => {
    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    await show(HomePage(params('vi')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tiến Anh');
    expect(screen.getByTestId('closing-contact')).toHaveAttribute('href', '/vi/contact');
    expect(screen.getAllByTestId('work-case-link')[0]).toHaveAttribute(
      'href',
      '/vi/projects/portfolio-platform',
    );
    expect(screen.queryByText(/vi-missing/)).toBeNull();
  });

  it('still shows the page when the project list or the CV check fails', async () => {
    content.getProjects.mockRejectedValue(new ApiUnavailableError('down'));
    content.getCvAvailability.mockRejectedValue(new Error('x'));
    await show(HomePage(params('en')));

    expect(screen.getByTestId('hero')).toBeInTheDocument();
    expect(screen.queryByTestId('selected-work')).toBeNull();
    expect(screen.getByTestId('cv-download')).toBeInTheDocument();
  });

  it('lets an error other than an outage through, and an outage of the profile reach the error page', async () => {
    content.getProjects.mockRejectedValue(new Error('bug'));
    await expect(HomePage(params('en'))).rejects.toThrow('bug');

    content.getProjects.mockResolvedValue(ok([]));
    content.getProfilePage.mockRejectedValue(new ApiUnavailableError('down'));
    await expect(HomePage(params('en'))).rejects.toBeInstanceOf(ApiUnavailableError);
  });

  it('shows the 404 when the profile does not exist', async () => {
    content.getProfilePage.mockResolvedValue({ kind: 'not-found' });
    await show(HomePage(params('en')));

    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });

  it('writes the metadata, with alternates when both languages exist', async () => {
    const metadata = await homeMetadata(params('vi'));

    expect(metadata.title).toEqual({ absolute: 'Tiến Anh · Kỹ sư backend' });
    expect(metadata.alternates?.languages).toBeDefined();
    expect(metadata.description).toBe('Tôi xây hệ thống.');
  });

  it('writes a plain title when the API gives nothing', async () => {
    content.getProfilePage.mockRejectedValue(new ApiUnavailableError('down'));
    const metadata = await homeMetadata(params('en'));

    expect(metadata.title).toEqual({ absolute: 'Portfolio' });
  });

  it('does not accept a language that does not exist', async () => {
    await expect(HomePage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});

describe('project list', () => {
  const props = (tag?: string) => ({ ...params('en'), searchParams: Promise.resolve({ tag }) });

  it('lists the projects of the language and the technologies to filter by', async () => {
    await show(ProjectsPage(props()));

    expect(screen.getAllByTestId(/^project-link-/)).toHaveLength(3);
    expect(screen.getByTestId('tag-.NET')).toBeInTheDocument();
    expect(screen.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens with the filter of the address, and counts what it shows', async () => {
    content.getProjects.mockResolvedValue(
      ok([{ ...summary('alpha'), tags: ['Docker'] }, summary('beta')]),
    );
    await show(ProjectsPage(props('Docker')));

    expect(screen.getByTestId('tag-Docker')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('projects-count')).toHaveTextContent('1 of 2 systems shown');
  });

  it('says case studies are being written when there are none', async () => {
    content.getProjects.mockResolvedValue(ok([]));
    await show(ProjectsPage(props()));

    expect(screen.getByTestId('projects-empty')).toBeInTheDocument();
  });

  it('treats a missing list like an empty one and has metadata', async () => {
    content.getProjects.mockResolvedValue({ kind: 'not-found' });
    await show(ProjectsPage(props()));

    expect(screen.getByTestId('projects-empty')).toBeInTheDocument();
    expect((await projectsMetadata(params('vi'))).alternates?.canonical).toBe(
      'http://localhost:3000/vi/projects',
    );
  });
});

describe('project page', () => {
  const props = (locale = 'en', slug = 'alpha') => params(locale, { slug });

  it('shows the sections that have text, a table of contents, and only safe links', async () => {
    content.getProject.mockResolvedValue(ok(detail('alpha')));
    await show(ProjectPage(props()));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Project alpha');
    const toc = within(screen.getByTestId('project-toc'));
    expect(toc.getAllByRole('link').map((link) => link.textContent)).toEqual(['Summary']);
    expect(screen.getByTestId('project-repo')).toHaveAttribute('href', 'https://github.com/x/y');
    expect(screen.queryByTestId('project-demo')).toBeNull();
    expect(screen.getByRole('img')).toHaveAttribute('alt', 'cover');
  });

  it('lists the headings of a case study in the table of contents and anchors them', async () => {
    content.getProject.mockResolvedValue(
      ok({
        ...detail('alpha'),
        body: L('## Problem\n\ntext\n\n## Key decisions\n\ntext', null),
      }),
    );
    await show(ProjectPage(props()));

    const toc = within(screen.getByTestId('project-toc'));
    const links = toc.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Problem', 'Key decisions']);
    expect(links[1]).toHaveAttribute('href', '#sec-decisions');
    expect(
      screen.getByRole('heading', { name: 'Key decisions' }).closest('section'),
    ).toHaveAttribute('id', 'sec-decisions');
  });

  it('writes the cover as the large card picture of a project', async () => {
    content.getProject.mockResolvedValue(ok(detail('alpha')));
    const metadata = await projectMetadata(props());

    expect(metadata.openGraph?.images).toEqual([
      { url: 'http://localhost:3000/media/c.png', alt: 'cover' },
    ]);
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
  });

  it('takes the text of the language only for the parts of the case study', async () => {
    content.getProject.mockResolvedValue(
      ok({
        ...detail('alpha'),
        body: L('## Problem\n\nEnglish text', '## Bài toán\n\nChữ Việt'),
      }),
    );
    await show(ProjectPage(props('vi')));

    const toc = within(screen.getByTestId('project-toc'));
    expect(toc.queryByText('Problem')).toBeNull();
    expect(toc.getByText('Bài toán')).toBeInTheDocument();
  });

  it('answers a missing project with the 404', async () => {
    content.getProject.mockResolvedValue({ kind: 'not-found' });

    await expect(ProjectPage(props())).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(projectMetadata(props())).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('answers a project without the language with a notice, not an error, and keeps it out of the index', async () => {
    content.getProject.mockResolvedValue(ok(detail('alpha', null)));
    await show(ProjectPage(props('vi')));

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(screen.getByTestId('notice-other-language')).toHaveAttribute('href', '/projects/alpha');
    const metadata = await projectMetadata(props('vi'));
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it('writes metadata from the summary, with alternates for both languages', async () => {
    content.getProject.mockResolvedValue(ok(detail('alpha')));
    const metadata = await projectMetadata(props());

    expect(metadata.title).toEqual({ absolute: 'Project alpha · Tien Anh' });
    expect(metadata.description).toBe('Summary');
    expect(metadata.alternates?.languages?.['x-default']).toBe(
      'http://localhost:3000/projects/alpha',
    );
  });

  it('draws the table of contents with one entry when the page has one section', async () => {
    const one = detail('alpha');
    content.getProject.mockResolvedValue(
      ok({
        ...one,
        productionSystemBlock: {
          scale: L(null, null),
          architecture: L(null, null),
          tradeOffs: L(null, null),
          measuredResults: L(null, null),
        },
        repositoryUrl: null,
        demoUrl: null,
        cover: null,
      }),
    );
    await show(ProjectPage(props()));

    expect(within(screen.getByTestId('project-toc')).getAllByRole('link')).toHaveLength(1);
  });
});

describe('cv page', () => {
  it('shows the CV in the language with the download', async () => {
    await show(CvPage(params('en')));

    expect(screen.getByTestId('cv-page-download')).toBeInTheDocument();
    expect(screen.getByText('Education')).toBeInTheDocument();
    expect(screen.getByText('BSc')).toBeInTheDocument();
    expect(screen.getByText('Uni')).toBeInTheDocument();
  });

  it('shows the 404 when there is no profile, and survives a failed availability check', async () => {
    content.getCvAvailability.mockRejectedValue(new Error('x'));
    await show(CvPage(params('vi')));
    expect(screen.getByTestId('cv-page-download')).toBeInTheDocument();

    content.getProfilePage.mockResolvedValue({ kind: 'not-found' });
    await show(CvPage(params('vi')));
    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });
});

describe('privacy page', () => {
  const page = {
    slug: 'privacy',
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-03T10:00:00Z',
    title: L('Privacy', 'Riêng tư'),
    body: L('We keep little.', 'Ít.'),
  };

  it('shows the policy', async () => {
    content.getPage.mockResolvedValue(ok(page));
    await show(PrivacyPage(params('en')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Privacy');
    expect(screen.getByText('We keep little.')).toBeInTheDocument();
    expect((await privacyMetadata(params('vi'))).description).toBe('Ít.');
  });

  it('shows a notice for a language it lacks, and for a page that is a draft in both languages (BR2.4)', async () => {
    content.getPage.mockResolvedValue(ok({ ...page, title: L('Privacy', null) }));
    await show(PrivacyPage(params('vi')));
    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect((await privacyMetadata(params('vi'))).robots).toEqual({ index: false, follow: false });

    cleanup();
    content.getPage.mockResolvedValue({ kind: 'not-found' });
    await show(PrivacyPage(params('en')));
    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('notice-other-language')).toBeNull();
    expect((await privacyMetadata(params('en'))).robots).toEqual({ index: false, follow: false });
  });
});

describe('layouts and error pages', () => {
  it('wraps a page in the header, the main area and the footer, with the name of the profile', async () => {
    await show(LocaleLayout({ ...params('vi'), children: <p>child</p> }));

    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('brand')).toHaveTextContent('Tiến Anh');
    expect(screen.getByRole('main')).toHaveTextContent('child');
    expect(screen.getByTestId('site-footer')).toHaveTextContent('Tiến Anh');
  });

  it('keeps the page when the profile cannot be read', async () => {
    content.getProfilePage.mockRejectedValue(new ApiUnavailableError('down'));
    await show(LocaleLayout({ ...params('en'), children: <p>child</p> }));

    expect(screen.getByTestId('brand')).toHaveTextContent('Portfolio');
    await expect(profileOrNull('x')).resolves.toBeNull();
    content.getProfilePage.mockRejectedValue(new Error('bug'));
    await expect(profileOrNull('x')).rejects.toThrow('bug');
    expect(siteNameOf(null, 'en')).toBe('Portfolio');
    await expect(resolveLocale(params('vi'))).resolves.toBe('vi');
  });

  it('turns an unknown address into the 404 of the language', async () => {
    expect(() => UnknownPage()).toThrow('NEXT_NOT_FOUND');
    requestHeaders.values.set('x-locale', 'vi');
    await show(LocaleNotFound());
    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/vi');
    await show(RootNotFound());
    expect(screen.getByTestId('root-not-found')).toBeInTheDocument();
  });

  it('shows the 503 notice and keeps the page out of the index', () => {
    render(<LocaleError />);

    expect(screen.getByTestId('unavailable')).toBeInTheDocument();
    expect(document.head.querySelector('meta[name="robots"]')).not.toBeNull();
  });
});

describe('root layout', () => {
  const html = async () => renderToStaticMarkup(await RootLayout({ children: <p>content</p> }));

  it('puts the nonce on the boot script and takes the language from the request', async () => {
    requestHeaders.values.set('x-nonce', 'abc123');
    requestHeaders.values.set('x-locale', 'vi');
    const markup = await html();

    expect(markup).toContain('<html lang="vi"');
    expect(markup).toContain('nonce="abc123"');
    expect(markup).not.toContain('umami');
  });

  it('adds Umami only when it is configured, with the same nonce', async () => {
    requestHeaders.values.set('x-nonce', 'abc123');
    vi.stubEnv('UMAMI_WEBSITE_ID', 'id');
    vi.stubEnv('UMAMI_SCRIPT_ORIGIN', 'https://stats.example.com');

    expect(await html()).toContain('src="https://stats.example.com/script.js"');
  });

  it('defaults to English and boots with guarded storage access', async () => {
    expect(await html()).toContain('<html lang="en"');
    expect(BOOT_SCRIPT).toContain("classList.add('js')");
    expect((BOOT_SCRIPT.match(/try\{/g) ?? []).length).toBe(2);
  });

  it('runs: marks the page, applies the saved mode and keeps the campaign', () => {
    window.history.pushState({}, '', '/?utm_campaign=spring');
    localStorage.setItem('theme', 'dark');
    document.documentElement.className = '';

    new Function(BOOT_SCRIPT)();

    expect(document.documentElement).toHaveClass('js', 'dark');
    expect(sessionStorage.getItem('utm_campaign')).toBe('spring');
    window.history.pushState({}, '', '/');
    localStorage.clear();
    sessionStorage.clear();
  });
});

describe('sitemap route', () => {
  it('answers the XML of the pages and projects', async () => {
    const response = await sitemap();

    expect(response.headers.get('Content-Type')).toContain('application/xml');
    expect(await response.text()).toContain('/vi/projects/portfolio-platform');
  });

  it('answers a real 503 when the API is down and nothing is kept', async () => {
    content.getProjects.mockRejectedValue(new ApiUnavailableError('down'));
    const response = await sitemap();

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('60');
  });

  it('does not hide an unexpected error', async () => {
    content.getProjects.mockRejectedValue(new Error('bug'));

    await expect(sitemap()).rejects.toThrow('bug');
  });

  it('keeps the other addresses when only the policy cannot be read', async () => {
    content.getPage.mockRejectedValue(new ApiUnavailableError('down'));
    const response = await sitemap();
    const xml = await response.text();

    expect(response.status).toBe(200);
    expect(xml).toContain('/vi/projects/portfolio-platform</loc>');
    expect(xml).not.toContain('/privacy');
  });
});

describe('startup', () => {
  it('warms the cache and logs the result, never throwing', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    content.getProjects.mockRejectedValue(new Error('x'));
    resetLogger();

    await expect(warmUp()).resolves.toBeUndefined();

    expect(String(write.mock.calls.at(-1)?.[0])).toContain('"outcome":"partial"');
    write.mockRestore();
    resetLogger();
  });

  it('checks the secret on start, and warms up unless switched off', async () => {
    vi.useFakeTimers();
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('REVALIDATE_SECRET', 'x'.repeat(32));
    vi.stubEnv('WARM_UP', 'off');
    await register();
    vi.stubEnv('WARM_UP', 'on');
    await register();
    await vi.advanceTimersByTimeAsync(600);
    expect(content.getProfilePage).toHaveBeenCalled();

    vi.stubEnv('REVALIDATE_SECRET', 'short');
    await expect(register()).rejects.toThrow(/REVALIDATE_SECRET/);
    vi.stubEnv('NEXT_RUNTIME', 'edge');
    await expect(register()).resolves.toBeUndefined();
    vi.useRealTimers();
  });
});

describe('post-deploy content rendering', () => {
  it.each(['en', 'vi'] as const)(
    'reads the Home closing from the validated %s API response',
    async (locale) => {
      const { getPublicBranding } = await import('@/lib/api/branding');
      const { getPublicBranding: read } =
        await vi.importActual<typeof import('@/lib/api/branding')>('@/lib/api/branding');
      const { translator } = await import('@/lib/i18n');
      const t = translator(locale);
      for (const [title, text] of [
        ['Title ' + locale, '<em>' + locale + '</em>'],
        ['Title ' + locale, null],
        [undefined, 'Body ' + locale],
        [null, null],
        ['', '  '],
        ['  ', ''],
        [undefined, undefined],
      ] as const) {
        const payload = {
          siteName: 'Fixture',
          logoDisplayMode: 'besideName',
          public: { theme: 'workshop' },
          admin: { theme: 'workshop' },
          closingTitle: title,
          closingText: text,
        };
        vi.mocked(getPublicBranding).mockImplementationOnce((lang) =>
          read(lang, {
            fetchImpl: async (url) => {
              expect(String(url)).toContain('?lang=' + locale);
              return Response.json(payload);
            },
          }),
        );
        const html = new DOMParser().parseFromString(
          renderToStaticMarkup(await HomePage(params(locale))),
          'text/html',
        );
        const heading = html.querySelector('#h-end')!;
        expect(heading.textContent).toBe(title?.trim() || t('home.closing.title'));
        expect(heading.nextElementSibling?.textContent).toBe(
          text?.trim() || t('home.closing.text'),
        );
      }
    },
  );

  it.each(['en', 'vi'] as const)(
    'uses the configured flow title in the %s heading and contents',
    async (locale) => {
      const { translator } = await import('@/lib/i18n');
      for (const renderer of ['cabinet-stepper', 'systems']) {
        for (const title of [L('Walk step\u00a0by\u00a0step', 'Đi từng\u00a0bước'), L(' ', null)]) {
          const flow = {
            version: 1,
            renderer,
            scene: renderer === 'systems' ? 'nvr' : null,
            title,
            steps: [{ on: [], run: [], title: L('One', 'Một'), text: L('Read', 'Đọc'), log: [] }],
          };
          content.getProject.mockResolvedValue(ok({ ...detail('fixture'), flow }));
          const html = new DOMParser().parseFromString(
            renderToStaticMarkup(await ProjectPage(params(locale, { slug: 'fixture' }))),
            'text/html',
          );
          const id = renderer === 'systems' ? 'flow' : 'loan';
          const heading = html.querySelector('#sec-' + id + ' h2');
          const expected =
            title[locale]?.trim() ||
            translator(locale)(id === 'loan' ? 'project.loan' : 'project.flow');
          expect(heading?.textContent).toBe(expected);
          expect(html.querySelector('.toc a[href="#sec-' + id + '"]')?.textContent).toBe(expected);
        }
      }
    },
  );

  it.each(['en', 'vi'] as const)(
    'writes one status for each kind of period on the %s Home',
    async (locale) => {
      const entry = (name: string, endMonth: string | null, hideDates: boolean) => ({
        kind: 'work',
        organization: L(name, name),
        role: L('Dev', 'Dev'),
        startMonth: '2020-03',
        endMonth,
        description: L('Text', 'Chữ'),
        achievements: [],
        hideDates,
      });
      content.getProfilePage.mockResolvedValue(
        ok({
          ...profile,
          experiences: [
            entry('a', null, false),
            entry('b', null, true),
            entry('c', '2024-05', false),
            entry('d', '2024-05', true),
          ],
        }),
      );
      const { container } = await show(HomePage(params(locale)));
      const present = locale === 'en' ? 'Present' : 'nay';
      const rows = Array.from(container.querySelectorAll('.d-roles > li'), (row) => [
        row.querySelector('.d-org')?.textContent,
        row.querySelector('.d-when')?.textContent ?? null,
      ]);
      expect(rows).toEqual([
        ['a', `03/2020 – ${present}`],
        ['b', locale === 'en' ? 'Current' : 'Hiện tại'],
        ['c', '03/2020 – 05/2024'],
        ['d', null],
      ]);
    },
  );

  it.each([
    { languages: [] },
    { languages: ['en'] },
    { languages: ['vi'] },
    { languages: ['en', 'vi'] },
  ])('publishes matching privacy metadata and sitemap entries (%j)', async ({ languages }) => {
    const page = {
      title: L('Policy', 'Chính sách'),
      body: L('Body', 'Nội dung'),
      availableLanguages: languages,
    };
    content.getPage.mockResolvedValue(ok(page));
    const xml = await (await sitemap()).text();
    for (const locale of ['en', 'vi'] as const) {
      const path = locale === 'vi' ? '/vi/privacy' : '/privacy';
      expect(
        xml.includes(path + '</loc>') &&
          (locale === 'vi' || /<loc>[^<]+(?<!\/vi)\/privacy<\/loc>/.test(xml)),
      ).toBe(languages.includes(locale));
      expect(Boolean((await privacyMetadata(params(locale))).robots)).toBe(
        !languages.includes(locale),
      );
    }
  });
});
