import type { ProfilePage } from '@portfolio/api-client';
import { render, screen } from '@testing-library/react';
import { getImageProps } from 'next/image';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CvAction } from '@/components/pages/CvAction';
import { Hero } from '@/components/pages/HomeSections';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('next/image', { spy: true });

afterEach(() => vi.unstubAllEnvs());

const L = (en: string | null, vi: string | null) => ({ en, vi });

type Profile = NonNullable<ProfilePage['profile']>;

const profile = (patch: Partial<Profile> = {}): ProfilePage => ({
  profile: {
    fullName: L('Tien Anh', 'Tiến Anh'),
    headline: L('Backend engineer', 'Kỹ sư backend'),
    summary: L('I build systems.', 'Tôi xây hệ thống.'),
    statement: L('I build back ends for real hardware.', 'Tôi xây back end cho phần cứng thật.'),
    links: [],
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

describe('Hero with all the data (U15, AC7)', () => {
  it('shows the picture, the name, the role, the statement as the h1, the lead and the two actions', () => {
    hero(
      profile({
        showcase: { availabilityLine: L('Full-time or freelance · Remote', 'Từ xa') },
      }),
    );

    expect(screen.getByTestId('media-image')).toHaveAttribute('src', '/media/me.jpg');
    expect(screen.getByTestId('hero-name')).toHaveTextContent('Tien Anh');
    expect(screen.getByTestId('availability-line').textContent).toBe(
      'Full-time or freelance ·\u00a0Remote',
    );
    expect(screen.getByText('Backend engineer')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'I build back ends for real hardware.',
    );
    expect(screen.getByText('I build systems.')).toBeInTheDocument();
    expect(screen.getByTestId('cv-download')).toHaveClass('btn', 'primary');
    expect(screen.getByTestId('hero-see-work')).toHaveAttribute('href', '#s-work');
  });

  it('takes the text of the language, and the alternative text of the picture', () => {
    hero(profile(), 'vi');

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', 'Chân dung');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Tôi xây back end cho phần cứng thật.',
    );
    expect(screen.getByTestId('hero-see-work')).toHaveTextContent('Xem dự án tiêu biểu');
  });

  it('keeps each availability separator with the word after it', () => {
    hero(profile({ showcase: { availabilityLine: L('Full-time · Hanoi · Remote', null) } }));

    expect(screen.getByTestId('availability-line').textContent).toBe(
      'Full-time ·\u00a0Hanoi ·\u00a0Remote',
    );
  });

  it('keeps the order: who, the h1, the lead, then the actions, and the board after the text', () => {
    const { container } = hero(profile());

    const order = [
      screen.getByTestId('hero-name'),
      screen.getByRole('heading', { level: 1 }),
      screen.getByText('I build systems.'),
      screen.getByTestId('cv-download'),
      container.querySelector<HTMLElement>('[data-parity="toolwall"]')!,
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
    expect(section).toHaveAttribute('aria-labelledby', 'h-top');
    expect(section.className).not.toContain('reveal');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('id', 'h-top');
  });
});

describe('Hero with data missing (FR6.1)', () => {
  it('has the name as the h1 when there is no statement in the language', () => {
    hero(profile({ statement: L('Only English', null) }), 'vi');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tiến Anh');
  });

  it('draws the square with the initials of the name when there is no avatar', () => {
    hero(profile({ avatar: null }));

    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.getByTestId('media-placeholder')).toBeInTheDocument();
  });

  it('has exactly one h1, the name of the site, and no picture when there is no profile', () => {
    const { container } = hero({ profile: null, experiences: [], skills: [] });

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Site Name');
    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.getByTestId('cv-download')).toBeInTheDocument();
    expect(container.querySelector('[data-parity="toolwall"] svg')).not.toBeNull();
  });

  it('uses the name of the site when the name has no translation for the language', () => {
    hero(
      profile({ fullName: L('Tien Anh', null), statement: null, avatar: null }),
      'vi',
      'Portfolio',
    );

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Portfolio');
  });

  it('leaves out the role and the lead instead of leaving an empty line', () => {
    const { container } = hero(profile({ headline: L(null, null), summary: L('  ', null) }));

    expect(container.querySelector('.hero-role')).toBeNull();
    expect(container.querySelector('.hero-summary')).toBeNull();
    expect(container.querySelectorAll('p:empty')).toHaveLength(0);
  });

  it('prints no availability line when there is none in the language', () => {
    hero(profile({ showcase: { availabilityLine: L('Remote', null) } }), 'vi');

    expect(screen.queryByTestId('availability-line')).toBeNull();
  });

  it('shows an avatar without alternative text with the portrait of the name as its alt', () => {
    hero(profile({ avatar: { publicPath: '/media/me.jpg', alt: L(null, null) } }));

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', 'Portrait of Tien Anh');
  });
});

describe('Hero with a long name (FR6.2)', () => {
  const long = 'Nguyễn Thị Phương Thảo Trần Hoàng Anh Tiến Đặng Quốc Việt '.repeat(2).trim();

  it('writes the whole statement in the h1 and does not cut it', () => {
    hero(profile({ statement: L(long, long) }), 'vi');

    expect(long.length).toBeGreaterThan(80);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(long);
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
    expect(button).toHaveClass('btn', 'primary');
    expect(button).toHaveAttribute('download');
  });

  it('keeps the secondary variant', () => {
    render(<CvAction locale="en" availability={null} variant="secondary" />);

    expect(screen.getByTestId('cv-download')).toHaveClass('btn');
    expect(screen.getByTestId('cv-download')).not.toHaveClass('primary');
  });
});

describe('SiteFooter (FR3.3)', () => {
  it('links GitHub and LinkedIn from the profile, and leaves out one the owner does not have', () => {
    const { rerender } = render(
      <SiteFooter
        locale="en"
        siteName="A"
        links={[
          { kind: 'github', label: null, url: 'https://github.com/x' },
          { kind: 'linkedin', label: null, url: 'https://linkedin.com/in/x' },
        ]}
      />,
    );
    expect(screen.getByTestId('footer-github')).toHaveAttribute('href', 'https://github.com/x');
    expect(screen.getByTestId('footer-linkedin')).toHaveAttribute(
      'href',
      'https://linkedin.com/in/x',
    );

    rerender(
      <SiteFooter
        locale="en"
        siteName="A"
        links={[{ kind: 'github', label: null, url: 'https://github.com/x' }]}
      />,
    );
    expect(screen.queryByTestId('footer-linkedin')).toBeNull();
  });

  it('has no colour picker', () => {
    render(<SiteFooter locale="en" siteName="A" />);

    expect(screen.queryByRole('group', { name: /colou?r|bộ màu/i })).toBeNull();
  });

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

it('offers density variants of the configured library portrait', () => {
  const publicPath = '/api/public/media/10000000-0000-4000-9000-000000000001.webp';
  hero(profile({ avatar: { publicPath, alt: L('Image', 'Ảnh') } }));
  const image = screen.getByTestId('media-image');
  const candidates = image.getAttribute('srcset')?.split(', ') ?? [];
  // Vitest runs Next's optimizer helper with its defaults instead of the bundled next.config.
  expect(getImageProps).toHaveBeenCalledWith({ src: publicPath, alt: '', width: 80, height: 80 });
  expect(candidates).toHaveLength(2);
  for (const [index, candidate] of candidates.entries()) {
    const [path, density] = candidate.split(' ');
    const url = new URL(path!, 'https://fixture.test');
    expect(url.searchParams.get('url')).toBe(publicPath);
    expect(density).toBe(index + 1 + 'x');
  }
});
