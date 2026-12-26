import { render, screen } from '@testing-library/react';
import ContactPage, { generateMetadata } from '@/app/[locale]/contact/page';
import CvPage from '@/app/[locale]/cv/page';
import { translator } from '@/lib/i18n';
import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { SITE_KEY, params } from './support';

const content = vi.hoisted(() => ({
  getPage: vi.fn(),
  getProfilePage: vi.fn(),
  getCvAvailability: vi.fn(),
}));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

const ok = <T,>(data: T) => ({ kind: 'ok' as const, data, stale: false });

const on = () => {
  vi.stubEnv('FEATURE_CONTACT', 'true');
  vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
};

beforeEach(() => {
  vi.clearAllMocks();
  content.getPage.mockResolvedValue(ok({}));
  content.getProfilePage.mockResolvedValue(ok({ profile: null, experiences: [], skills: [] }));
  content.getCvAvailability.mockResolvedValue(ok({ en: true, vi: true }));
});
afterEach(() => vi.unstubAllEnvs());

describe('the contact page', () => {
  it.each([
    ['off', 'false', SITE_KEY],
    ['without a site key', 'true', ''],
  ])('does not exist when it is %s', async (_name, flag, key) => {
    vi.stubEnv('FEATURE_CONTACT', flag);
    vi.stubEnv('TURNSTILE_SITE_KEY', key);

    await expect(ContactPage(params('en'))).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(generateMetadata(params('en'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('may be indexed and names both languages', async () => {
    on();

    const metadata = await generateMetadata(params('vi'));

    expect(metadata.title).toEqual({ absolute: 'Liên hệ · Portfolio' });
    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates).toMatchObject({
      canonical: 'http://localhost:3000/vi/contact',
      languages: { en: 'http://localhost:3000/contact' },
    });
  });

  it('shows the note with a link to the privacy page', async () => {
    on();

    render(await ContactPage(params('vi')));

    expect(screen.getByTestId('contact-privacy-note')).toHaveTextContent('6 tháng');
    expect(screen.getByTestId('contact-privacy-link')).toHaveAttribute('href', '/vi/privacy');
  });

  it.each([
    ['there is none', () => content.getPage.mockResolvedValue({ kind: 'not-found' })],
    ['the API fails', () => content.getPage.mockRejectedValue(new ApiUnavailableError('down'))],
  ])('links to the privacy page as the footer does, also when %s', async (_name, arrange) => {
    on();
    arrange();

    render(await ContactPage(params('en')));

    expect(screen.getByTestId('contact-privacy-note')).toHaveTextContent('after 6 months');
    expect(screen.getByTestId('contact-privacy-link')).toHaveAttribute('href', '/privacy');
    expect(screen.getByTestId('contact-form')).toBeInTheDocument();
  });
});

describe('the other ways to reach the owner (U15)', () => {
  const withLinks = (links: { kind: string; label: string | null; url: string }[]) =>
    content.getProfilePage.mockResolvedValue(
      ok({
        profile: {
          fullName: { en: 'A', vi: 'A' },
          headline: { en: null, vi: null },
          summary: { en: null, vi: null },
          links,
          avatar: null,
        },
        experiences: [],
        skills: [],
      }),
    );

  it('puts the form on the left as the lending slip and the other ways on the right', async () => {
    on();
    withLinks([{ kind: 'email', label: null, url: 'mailto:me@example.test' }]);

    render(await ContactPage(params('en')));

    const slip = screen.getByTestId('contact-form').closest('.slip')!;
    const side = screen.getByTestId('contact-page').querySelector('.ct-side')!;
    expect(slip).toHaveAttribute('id', 'slip');
    expect(slip).toHaveTextContent('Lending slip');
    expect(slip.compareDocumentPosition(side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Other ways' })).toBeInTheDocument();
  });

  it('links the email, GitHub and LinkedIn of the profile, the last two in a new tab', async () => {
    on();
    withLinks([
      { kind: 'email', label: null, url: 'mailto:me@example.test' },
      { kind: 'github', label: null, url: 'https://github.com/x' },
      { kind: 'linkedin', label: null, url: 'https://linkedin.com/in/x' },
    ]);

    render(await ContactPage(params('vi')));

    expect(screen.getByTestId('contact-owner-email')).toHaveTextContent('me@example.test');
    expect(screen.getByRole('heading', { level: 2, name: 'Cách khác' })).toBeInTheDocument();
    for (const [id, href] of [
      ['contact-github', 'https://github.com/x'],
      ['contact-linkedin', 'https://linkedin.com/in/x'],
    ] as const) {
      expect(screen.getByTestId(id)).toHaveAttribute('href', href);
      expect(screen.getByTestId(id)).toHaveAttribute('target', '_blank');
      expect(screen.getByTestId(id)).toHaveAttribute('rel', expect.stringContaining('noopener'));
    }
  });

  it('shows no link that is not http, https or mailto, and no column when there is nothing', async () => {
    on();
    withLinks([{ kind: 'github', label: null, url: 'javascript:alert(1)' }]);

    render(await ContactPage(params('en')));

    expect(screen.queryByTestId('contact-github')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Other ways' })).toBeNull();
    expect(screen.getByTestId('contact-form')).toBeInTheDocument();
  });
});

describe('the way in from the other pages (US1.1)', () => {
  it('is on the CV page only while contact is on', async () => {
    const closed = render(await CvPage(params('en')));
    expect(screen.queryByTestId('cv-contact')).toBeNull();
    closed.unmount();
    on();

    render(await CvPage(params('vi')));

    expect(screen.getByTestId('cv-contact')).toHaveAttribute('href', '/vi/contact');
    expect(screen.getByTestId('cv-contact')).toHaveTextContent('Liên hệ tôi');
  });

  it('has the same words in both languages', () => {
    expect(translator('en')('home.hero.contact')).toBe('Contact me');
    expect(translator('vi')('home.hero.contact')).toBe('Liên hệ với tôi');
  });
});
