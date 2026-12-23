import type { ProfilePage } from '@portfolio/api-client';
import { render, screen } from '@testing-library/react';
import type { ApiResult } from '@/lib/api/api-fetch';

const content = vi.hoisted(() => ({
  getProfilePage: vi.fn(),
  getCvAvailability: vi.fn(),
  getPage: vi.fn(),
}));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import CvPage from '@/app/[locale]/cv/page';
import PrivacyPage from '@/app/[locale]/privacy/page';

const L = (en: string | null, vi: string | null) => ({ en, vi });
const ok = <T,>(data: T): ApiResult<T> => ({ kind: 'ok', data, stale: false });

const full: ProfilePage = {
  profile: {
    fullName: L('Tien Anh', 'Tiến Anh'),
    headline: L('Backend engineer', 'Kỹ sư backend'),
    summary: L('I build systems.', 'Tôi xây hệ thống.'),
    links: [],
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

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
const show = async (element: Promise<React.ReactElement>) => render(await element);

beforeEach(() => {
  vi.clearAllMocks();
  content.getProfilePage.mockResolvedValue(ok(full));
  content.getCvAvailability.mockResolvedValue(ok({ en: true, vi: true }));
});

describe('CV page (FR4.1, FR5.1, FR6.1)', () => {
  it('opens with a header that holds the title, the name and the download', async () => {
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    const header = page.querySelector('header.page-header');
    expect(page.firstElementChild).toBe(screen.getByTestId('crumbs'));
    expect(page.children[1]).toBe(header);
    expect(header?.querySelector('.eyebrow')).toHaveTextContent('Curriculum vitae');
    expect(header?.querySelector('h1')).toHaveTextContent('Tien Anh');
    expect(header?.querySelector('.cv-role-line')).toHaveTextContent('Backend engineer');
    expect(header).toContainElement(screen.getByTestId('cv-page-download'));
    expect(header?.querySelector('.reveal')).toBeNull();
    expect(page.querySelectorAll('h1')).toHaveLength(1);
  });

  it('gives each section a reveal and keeps its label and its timeline or chips', async () => {
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    const sections = Array.from(page.querySelectorAll('section'));
    expect(sections.map((section) => section.getAttribute('aria-labelledby'))).toEqual([
      'cv-experience',
      'cv-education',
      'cv-skills',
    ]);
    expect(sections.every((section) => section.classList.contains('reveal'))).toBe(true);
    expect(page.querySelectorAll('.cv-roles details')).toHaveLength(1);
    expect(page.querySelectorAll('ol.cv-edu > li')).toHaveLength(1);
    expect(page.querySelector('section[aria-labelledby="cv-skills"] ul.tags')).not.toBeNull();
  });

  it('makes the jobs an accordion with the current role open and marked, and no script', async () => {
    content.getProfilePage.mockResolvedValue(
      ok({
        ...full,
        experiences: [
          {
            ...full.experiences[0]!,
            kind: 'freelance',
            organization: L('Self', 'Tự do'),
            startMonth: '2025-10',
          },
          full.experiences[0]!,
          {
            ...full.experiences[0]!,
            organization: L('Old Co', 'Công ty cũ'),
            role: L('Dev', 'Dev'),
            startMonth: '2016-07',
            endMonth: '2020-02',
          },
          full.experiences[1]!,
        ],
      }),
    );
    await show(CvPage(params('en')));

    const roles = screen.getAllByTestId('cv-role');
    expect(
      roles.map(
        (role) =>
          `${role.querySelector('.cv-role-name')?.textContent} · ${role.querySelector('.cv-org')?.textContent}`,
      ),
    ).toEqual(['Lead · Self', 'Lead · Acme', 'Dev · Old Co']);
    expect(roles.map((role) => role.hasAttribute('open'))).toEqual([true, true, false]);
    expect(roles[0]!.querySelector('.cv-now')).toHaveTextContent('Current');
    expect(roles[2]!.querySelector('.cv-now')).toBeNull();
    expect(roles[2]!.querySelector('.cv-when')).toHaveTextContent('07/2016 – 02/2020');
    expect(roles[0]!.querySelector('.cv-when')).toHaveTextContent('10/2025 – Present');
    expect(screen.getByTestId('cv-page').querySelector('script')).toBeNull();
  });

  it('writes the current label in Vietnamese', async () => {
    await show(CvPage(params('vi')));

    expect(screen.getByTestId('cv-role').querySelector('.cv-now')).toHaveTextContent('Hiện tại');
  });

  it('leaves out the period of an entry that hides its dates', async () => {
    content.getProfilePage.mockResolvedValue(
      ok({
        ...full,
        experiences: [{ ...full.experiences[0]!, hideDates: true }, full.experiences[1]!],
      }),
    );
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    expect(page).toHaveTextContent('Lead');
    expect(page).toHaveTextContent('Acme');
    expect(page).not.toHaveTextContent('03/2020');
    expect(page).toHaveTextContent('09/2012');
  });

  it('leaves out the sections that have no data', async () => {
    content.getProfilePage.mockResolvedValue(
      ok({
        ...full,
        profile: { ...full.profile!, summary: L(null, null) },
        experiences: full.experiences.filter((entry) => entry.kind === 'work'),
        skills: [],
      }),
    );
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    expect(page.querySelector('#cv-summary')).toBeNull();
    expect(page.querySelector('#cv-education')).toBeNull();
    expect(page.querySelector('#cv-skills')).toBeNull();
    expect(page.querySelector('#cv-experience')).not.toBeNull();
  });

  it('keeps only the header when there is nothing else', async () => {
    content.getProfilePage.mockResolvedValue(ok({ profile: null, experiences: [], skills: [] }));
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    expect(page.querySelectorAll('section')).toHaveLength(0);
    expect(page.querySelector('header.page-header')).not.toBeNull();
  });

  it('draws no empty name line when the profile has no name', async () => {
    content.getProfilePage.mockResolvedValue(ok({ ...full, profile: null }));
    await show(CvPage(params('en')));

    expect(screen.getByTestId('cv-page').querySelector('header p.muted')).toBeNull();
  });

  it('puts the message in the header when no PDF can be built', async () => {
    content.getCvAvailability.mockResolvedValue(ok({ en: false, vi: false }));
    await show(CvPage(params('en')));

    const none = screen.getByTestId('cv-page-download-none');
    expect(none.closest('header.page-header')).not.toBeNull();
  });

  it('shows the 404 of the language when there is no profile', async () => {
    content.getProfilePage.mockResolvedValue({ kind: 'not-found' });
    await show(CvPage(params('vi')));

    expect(screen.getByTestId('not-found')).toBeInTheDocument();
  });
});

describe('privacy page (FR4.2, FR5.1)', () => {
  const page = {
    slug: 'privacy',
    publishedAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-02-03T10:00:00Z',
    title: L('Privacy', 'Riêng tư'),
    body: L('We keep **little**.', 'Ít.'),
  };

  it('puts the Markdown in the reading column and keeps the title at full width', async () => {
    content.getPage.mockResolvedValue(ok(page));
    await show(PrivacyPage(params('en')));

    const article = screen.getByTestId('privacy-page');
    const reading = article.querySelector('div.reading');
    expect(reading?.querySelector('.markdown')).not.toBeNull();
    expect(reading).not.toContainElement(article.querySelector('h1'));
    expect(Array.from(article.children).map((child) => child.tagName)).toEqual([
      'NAV',
      'H1',
      'P',
      'DIV',
    ]);
  });

  it('has no reveal', async () => {
    content.getPage.mockResolvedValue(ok(page));
    await show(PrivacyPage(params('en')));

    expect(screen.getByTestId('privacy-page').querySelector('.reveal')).toBeNull();
  });

  it('shows a notice, with no reading column, for a language it lacks', async () => {
    content.getPage.mockResolvedValue(ok({ ...page, title: L('Privacy', null) }));
    await show(PrivacyPage(params('vi')));

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(document.querySelector('.reading')).toBeNull();
  });
});
