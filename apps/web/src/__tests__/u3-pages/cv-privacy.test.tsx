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
    showcase: { availabilityLine: L('Full-time or freelance · Remote', 'Từ xa') },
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
    const header = page.querySelector('header.cvbar');
    expect(screen.queryByTestId('crumbs')).not.toBeInTheDocument();
    expect(header).not.toBeNull();
    expect(header?.querySelector('.eyebrow')).toHaveTextContent('Curriculum vitae');
    expect(header?.querySelector('h1')).toHaveTextContent('Tien Anh');
    expect(screen.getByTestId('cv-role-line')).toHaveTextContent('Backend engineer');
    expect(header).toContainElement(screen.getByTestId('cv-page-download'));
    expect(screen.getByTestId('availability-line').textContent).toBe(
      'Full-time or freelance ·\u00a0Remote',
    );
    expect(page.querySelectorAll('h1')).toHaveLength(1);
  });

  it('prints no availability line when the profile has none', async () => {
    content.getProfilePage.mockResolvedValue(
      ok({ ...full, profile: { ...full.profile!, showcase: null } }),
    );
    await show(CvPage(params('en')));

    expect(screen.queryByTestId('availability-line')).toBeNull();
  });

  it('keeps the experience, the education and the skills in one sheet, each under its heading', async () => {
    await show(CvPage(params('en')));

    const sheet = screen.getByTestId('cv-page').querySelector('.sheetcv')!;
    expect(Array.from(sheet.querySelectorAll(':scope > h2')).map((h) => h.textContent)).toEqual([
      'Experience',
      'Education',
      'Tools',
    ]);
    expect(sheet.querySelectorAll('[data-testid="cv-role"]')).toHaveLength(1);
    expect(sheet.querySelectorAll('h3.edu')).toHaveLength(1);
    expect(sheet.querySelector('.peg ul.tags')).not.toBeNull();
  });

  it('makes the jobs buttons that open and close their text, each open at first and the current one marked', async () => {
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
      roles.map((role) => {
        const heading = role.querySelector('h3')!;
        return `${heading.firstChild?.textContent} · ${heading.querySelector('span')?.textContent}`;
      }),
    ).toEqual(['Lead · Self', 'Lead · Acme', 'Dev · Old Co']);
    expect(roles.map((role) => role.classList.contains('open'))).toEqual([true, true, true]);
    expect(roles[0]!.querySelector('.when b')).toBeNull();
    expect(roles[2]!.querySelector('.when b')).toBeNull();
    expect(roles[2]!.querySelector('.when')).toHaveTextContent('07/2016 – 02/2020');
    expect(roles[0]!.querySelector('.when')).toHaveTextContent('10/2025 – Present');
    expect(screen.getByTestId('cv-page').querySelector('script')).toBeNull();

    // Every job stays open: there is nothing to fold it with.
    expect(screen.getByTestId('cv-roles').querySelector('button')).toBeNull();
  });

  it.each(['en', 'vi'] as const)(
    'shows current status once and leaves hidden dates neutral in %s',
    async (locale) => {
      const role = full.experiences[0]!;
      for (const endMonth of [null, '2024-05']) {
        for (const hideDates of [true, false]) {
          content.getProfilePage.mockResolvedValue(
            ok({ ...full, experiences: [{ ...role, endMonth, hideDates }] }),
          );
          const view = await show(CvPage(params(locale)));
          const status =
            screen.getByTestId('cv-role').querySelector('.when')?.textContent?.trim() ?? '';
          const present = locale === 'en' ? 'Present' : 'nay';
          const current = locale === 'en' ? 'Current' : 'Hiện tại';
          expect(status).toBe(
            hideDates ? (endMonth ? '' : current) : '03/2020 – ' + (endMonth ? '05/2024' : present),
          );
          view.unmount();
        }
      }
    },
  );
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

  it('leaves out the headings of the parts that have no data', async () => {
    content.getProfilePage.mockResolvedValue(
      ok({
        ...full,
        experiences: full.experiences.filter((entry) => entry.kind === 'work'),
        skills: [],
      }),
    );
    await show(CvPage(params('en')));

    const sheet = screen.getByTestId('cv-page').querySelector('.sheetcv')!;
    expect(Array.from(sheet.querySelectorAll(':scope > h2')).map((h) => h.textContent)).toEqual([
      'Experience',
    ]);
    expect(sheet.querySelector('h3.edu')).toBeNull();
    expect(sheet.querySelector('.peg')).toBeNull();
  });

  it('keeps only the header when there is nothing else', async () => {
    content.getProfilePage.mockResolvedValue(ok({ profile: null, experiences: [], skills: [] }));
    await show(CvPage(params('en')));

    const page = screen.getByTestId('cv-page');
    expect(page.querySelector('.sheetcv')).toBeNull();
    expect(page.querySelector('header.cvbar')).not.toBeNull();
  });

  it('draws no empty role line when the profile has no headline', async () => {
    content.getProfilePage.mockResolvedValue(ok({ ...full, profile: null }));
    await show(CvPage(params('en')));

    expect(screen.queryByTestId('cv-role-line')).toBeNull();
  });

  it('puts the message in the header when no PDF can be built', async () => {
    content.getCvAvailability.mockResolvedValue(ok({ en: false, vi: false }));
    await show(CvPage(params('en')));

    const none = screen.getByTestId('cv-page-download-none');
    expect(none.closest('header.cvbar')).not.toBeNull();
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

  it('puts the title in the head and the Markdown in the prose column after it', async () => {
    content.getPage.mockResolvedValue(ok(page));
    await show(PrivacyPage(params('en')));

    const article = screen.getByTestId('privacy-page');
    const prose = article.querySelector('div.prose');
    expect(prose?.querySelector('header.head h1')).toHaveTextContent('Privacy');
    expect(prose?.querySelector('.markdown')).not.toBeNull();
    expect(prose?.querySelector('.markdown')).toHaveTextContent('We keep little.');
    expect(article.querySelectorAll('h1')).toHaveLength(1);
    expect(article.firstElementChild).toBe(screen.getByTestId('crumbs'));
  });

  it('says when the policy was last changed', async () => {
    content.getPage.mockResolvedValue(ok(page));
    await show(PrivacyPage(params('vi')));
    expect(screen.getByTestId('privacy-updated')).toHaveTextContent(
      'Cập nhật lần cuối 3 tháng 2, 2026',
    );
  });

  it('shows a notice, with no text of the policy, for a language it lacks', async () => {
    content.getPage.mockResolvedValue(ok({ ...page, title: L('Privacy', null) }));
    await show(PrivacyPage(params('vi')));

    expect(screen.getByTestId('language-notice')).toBeInTheDocument();
    expect(document.querySelector('.prose')).toBeNull();
  });
});
