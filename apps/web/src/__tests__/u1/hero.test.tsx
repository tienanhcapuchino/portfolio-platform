import type { ProfilePage } from '@portfolio/api-client';
import { render, screen } from '@testing-library/react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CvAction } from '@/components/pages/CvAction';
import { Hero } from '@/components/pages/HomeSections';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => vi.unstubAllEnvs());

const L = (en: string | null, vi: string | null) => ({ en, vi });

type Profile = NonNullable<ProfilePage['profile']>;

const profile = (patch: Partial<Profile> = {}): ProfilePage => ({
  profile: {
    fullName: L('Tien Anh', 'Tiến Anh'),
    headline: L('Backend engineer', 'Kỹ sư backend'),
    summary: L('I build systems.', 'Tôi xây hệ thống.'),
    links: [
      { kind: 'github', label: null, url: 'https://github.com/x' },
      { kind: 'linkedin', label: null, url: 'https://linkedin.com/in/x' },
    ],
    avatar: { publicPath: '/media/me.jpg', alt: L('Portrait', 'Chân dung') },
    ...patch,
  },
  experiences: [],
  skills: [],
});

const hero = (page: ProfilePage, locale: 'en' | 'vi' = 'en', siteName = 'Site Name') =>
  render(
    <Hero locale={locale} page={page} availability={{ en: true, vi: true }} siteName={siteName} />,
  );

describe('Hero with all the data (FR1.1)', () => {
  it('shows the picture, the name, the tagline, the summary and the buttons', () => {
    hero(profile());

    expect(screen.getByTestId('media-image')).toHaveAttribute('src', '/media/me.jpg');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tien Anh');
    expect(screen.getByText('Backend engineer')).toBeInTheDocument();
    expect(screen.getByText('I build systems.')).toBeInTheDocument();
    expect(screen.getByTestId('cv-download')).toBeInTheDocument();
    expect(screen.getByTestId('hero-github')).toHaveAttribute('href', 'https://github.com/x');
    expect(screen.getByTestId('hero-linkedin')).toHaveAttribute(
      'href',
      'https://linkedin.com/in/x',
    );
  });

  it('takes the alternative text of the picture in the language of the page', () => {
    hero(profile(), 'vi');

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', 'Chân dung');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tiến Anh');
  });

  it('keeps the order of the DOM: name, tagline, summary, then the buttons', () => {
    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    hero(profile());

    const order = [
      screen.getByRole('heading', { level: 1 }),
      screen.getByText('Backend engineer'),
      screen.getByText('I build systems.'),
      screen.getByTestId('cv-download'),
      screen.getByTestId('hero-contact'),
      screen.getByTestId('hero-github'),
      screen.getByTestId('hero-linkedin'),
    ];
    order.slice(1).forEach((node, index) => {
      expect(
        order[index].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it('is named by its heading and does not use the entrance animation', () => {
    hero(profile());

    const section = screen.getByTestId('hero');
    expect(section).toHaveAttribute('aria-labelledby', 'hero-title');
    expect(section.className).not.toContain('reveal');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', 'hero-title');
  });
});

describe('Hero with data missing (FR6.1)', () => {
  it('shows the first letter in a hidden circle when there is no avatar', () => {
    hero(profile({ avatar: null }));

    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('T');
    expect(screen.getByTestId('media-placeholder')).toHaveAttribute('aria-hidden', 'true');
  });

  it('uses the letter of the Vietnamese name, with its mark, on the Vietnamese page', () => {
    hero(profile({ avatar: null, fullName: L('Dang', 'Đặng Anh') }), 'vi');

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('Đ');
  });

  it('has exactly one h1, the name of the site, and no picture when there is no profile', () => {
    hero({ profile: null, experiences: [], skills: [] });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Site Name');
    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.queryByTestId('media-placeholder')).toBeNull();
    expect(screen.queryByTestId('hero-github')).toBeNull();
    expect(screen.getByTestId('cv-download')).toBeInTheDocument();
  });

  it('uses the name of the site when the name has no translation for the language', () => {
    hero(profile({ fullName: L('Tien Anh', null), avatar: null }), 'vi', 'Portfolio');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Portfolio');
    expect(screen.getByRole('heading', { level: 1 }).textContent).not.toBe('');
    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('P');
  });

  it('leaves out the tagline and the summary instead of leaving an empty line', () => {
    const { container } = hero(profile({ headline: L(null, null), summary: L('  ', null) }));

    expect(container.querySelector('.hero-headline')).toBeNull();
    expect(container.querySelector('.hero-summary')).toBeNull();
    expect(container.querySelectorAll('p:empty')).toHaveLength(0);
  });

  it('leaves out the buttons of the links it does not have', () => {
    hero(profile({ links: [{ kind: 'github', label: 'Code', url: 'https://github.com/x' }] }));

    expect(screen.getByTestId('hero-github')).toHaveTextContent('Code');
    expect(screen.queryByTestId('hero-linkedin')).toBeNull();
  });

  it('shows both link buttons with their own text, or the default text', () => {
    hero(
      profile({
        links: [
          { kind: 'github', label: null, url: 'https://github.com/x' },
          { kind: 'linkedin', label: 'My profile', url: 'https://linkedin.com/in/x' },
        ],
      }),
    );

    expect(screen.getByTestId('hero-github')).toHaveTextContent('GitHub');
    expect(screen.getByTestId('hero-linkedin')).toHaveTextContent('My profile');
  });

  it('shows an avatar without alternative text as a picture with an empty alt', () => {
    hero(profile({ avatar: { publicPath: '/media/me.jpg', alt: L(null, null) } }));

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', '');
  });
});

describe('Hero and the feature flag of Contact (FR1.1)', () => {
  it('has no Contact button when the feature is off', () => {
    vi.stubEnv('FEATURE_CONTACT', 'false');
    hero(profile());

    expect(screen.queryByTestId('hero-contact')).toBeNull();
  });

  it('has a Contact button to the page of the language when the feature is on', () => {
    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    hero(profile(), 'vi');

    expect(screen.getByTestId('hero-contact')).toHaveAttribute('href', '/vi/contact');
  });
});

describe('Hero with a long name (FR6.2)', () => {
  const long = 'Nguyễn Thị Phương Thảo Trần Hoàng Anh Tiến Đặng Quốc Việt '.repeat(2).trim();

  it('writes the whole name in the h1 and does not cut it', () => {
    hero(profile({ fullName: L(long, long) }), 'vi');

    expect(long.length).toBeGreaterThan(80);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(long);
  });

  it('keeps the first letter of a long name that starts with a mark', () => {
    hero(profile({ avatar: null, fullName: L(long, long) }), 'vi');

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('N');
  });
});

describe('CvAction keeps its states (FR1.1)', () => {
  it('shows the message and no button when no CV can be built', () => {
    render(<CvAction locale="en" availability={{ en: false, vi: false }} />);

    expect(screen.queryByTestId('cv-download')).toBeNull();
    expect(screen.getByTestId('cv-download-none')).toBeInTheDocument();
  });

  it('keeps the button a link with the button classes', () => {
    render(<CvAction locale="en" availability={null} />);

    const button = screen.getByTestId('cv-download');
    expect(button).toHaveClass('button', 'button-primary');
    expect(button).toHaveAttribute('download');
  });

  it('keeps the secondary variant', () => {
    render(<CvAction locale="en" availability={null} variant="secondary" />);

    expect(screen.getByTestId('cv-download')).toHaveClass('button-secondary');
  });
});

describe('SiteFooter (FR3.3)', () => {
  it('keeps the copyright, the privacy link and the test ids', () => {
    render(<SiteFooter locale="vi" siteName="Tiến Anh" />);

    expect(screen.getByTestId('site-footer')).toHaveTextContent('Tiến Anh');
    expect(screen.getByTestId('footer-privacy')).toHaveAttribute('href', '/vi/privacy');
  });

  it('has the feed link only when the feed is on', () => {
    vi.stubEnv('FEATURE_RSS', 'true');
    render(<SiteFooter locale="en" siteName="Tien Anh" />);

    expect(screen.getByTestId('footer-rss')).toHaveAttribute('href', '/rss.xml');
  });
});
