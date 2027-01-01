import type { PublicBranding } from '@portfolio/api-client';
import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiUnavailableError } from '@/lib/api/api-fetch';

// The palette of the layout lists the projects; this test has none, and the layout keeps the page without them.
const content = vi.hoisted(() => ({
  getProfilePage: vi.fn(),
  getProjects: () => Promise.reject(new Error('no projects here')),
  getCvAvailability: () => Promise.reject(new Error('no answer here')),
}));
const branding = vi.hoisted(() => ({ getPublicBranding: vi.fn() }));
vi.mock('@/lib/api/content', () => content);
vi.mock('@/lib/api/branding', () => branding);
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => (name === 'x-locale' ? 'vi' : null) }),
}));

import RootLayout, { generateMetadata } from '@/app/layout';
import LocaleLayout from '@/app/[locale]/layout';
import type { BrandLogo } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { brandLogoOf, defaultBranding } from '@/lib/branding/model';
import { currentMonth } from '@/lib/current-month';
import { STATIC_TAGS, isKnownTag } from '@/lib/revalidation';
import { siteNameOf } from '@/lib/page-data';

const picture = (name: string) => ({
  path: `/api/public/media/${name}.webp`,
  width: 240,
  height: 60,
  alt: null,
});

const logo = (mode: BrandLogo['mode'], dark = false): BrandLogo => ({
  light: { path: '/api/public/media/l.webp', width: 240, height: 60 },
  dark: dark ? { path: '/api/public/media/d.webp', width: 240, height: 60 } : null,
  mode,
});

const look = (change: Partial<PublicBranding> = {}): PublicBranding => ({
  ...defaultBranding('Studio Anh'),
  ...change,
});

const serve = (value: PublicBranding | null) => branding.getPublicBranding.mockResolvedValue(value);

beforeEach(() => {
  vi.clearAllMocks();
  document.documentElement.className = '';
  content.getProfilePage.mockRejectedValue(new ApiUnavailableError('down'));
  serve(null);
});

describe('the header of the public site (BR22.1, BR22.2, BR22.4, BR22.7)', () => {
  it('shows only the name when there is no logo, as before U11', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" logo={null} />);

    expect(screen.getByTestId('brand')).toHaveTextContent('Tien Anh');
    expect(screen.queryByTestId('brand-logo')).toBeNull();
    expect(screen.getByTestId('brand')).toHaveAccessibleName('TA Tien Anh, home page');
  });

  it('shows the logo next to the name, with an empty alt so the name is not read twice', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" logo={logo('besideName')} />);

    const img = screen.getByTestId('brand-logo');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('src', '/api/public/media/l.webp');
    expect(screen.getByTestId('brand')).toHaveTextContent('Tien Anh');
    expect(screen.getByTestId('brand')).toHaveAccessibleName('Tien Anh, home page');
  });

  it('shows the logo in place of the name, with the name as its alt', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" logo={logo('replacesName')} />);

    const brand = screen.getByTestId('brand');
    expect(screen.getByTestId('brand-logo')).toHaveAttribute('alt', 'Tien Anh');
    expect(brand).toHaveClass('brand--replaced');
    expect(brand.querySelector('.brand-name')).toBeNull();
    expect(brand).toHaveAccessibleName('Tien Anh, home page');
  });

  it('declares the real size of the image so the page does not shift', () => {
    render(<SiteHeader locale="en" siteName="A" logo={logo('besideName')} />);

    const img = screen.getByTestId('brand-logo');
    expect(img).toHaveAttribute('width', '240');
    expect(img).toHaveAttribute('height', '60');
  });

  it('adds the dark image only when there is one, and pairs it with the light one', () => {
    const { unmount } = render(<SiteHeader locale="en" siteName="A" logo={logo('besideName')} />);
    expect(screen.queryByTestId('brand-logo-dark')).toBeNull();
    expect(screen.getByTestId('brand-logo')).not.toHaveClass('brand-logo--paired');
    unmount();

    render(<SiteHeader locale="en" siteName="A" logo={logo('besideName', true)} />);

    expect(screen.getByTestId('brand-logo')).toHaveClass('brand-logo--paired');
    const dark = screen.getByTestId('brand-logo-dark');
    expect(dark).toHaveAttribute('src', '/api/public/media/d.webp');
  });

  it.each(['besideName', 'replacesName'] as const)(
    'falls back to the name as text when the image fails to load (%s)',
    (mode) => {
      render(<SiteHeader locale="en" siteName="Tien Anh" logo={logo(mode, true)} />);

      fireEvent.error(screen.getByTestId('brand-logo'));

      expect(screen.queryByTestId('brand-logo')).toBeNull();
      expect(screen.queryByTestId('brand-logo-dark')).toBeNull();
      expect(screen.getByTestId('brand')).toHaveTextContent('Tien Anh');
    },
  );

  it('takes the logo of the public site from the answer, with the mode of the owner', () => {
    const answer = look({
      logoDisplayMode: 'replacesName',
      public: { theme: 'blueprint', logo: { light: picture('p'), dark: picture('pd') } },
    });

    expect(brandLogoOf(answer)).toEqual({
      light: { path: '/api/public/media/p.webp', width: 240, height: 60 },
      dark: { path: '/api/public/media/pd.webp', width: 240, height: 60 },
      mode: 'replacesName',
    });
    expect(brandLogoOf(look())).toBeNull();
    expect(brandLogoOf(null)).toBeNull();
  });
});

describe('the footer of the public site (BR25.2, BR25.4)', () => {
  const year = currentMonth().year;

  it.each([
    ['2026-12-31T16:30:00Z', 2026],
    ['2026-12-31T17:30:00Z', 2027],
  ])('writes the year of the owner, not the UTC one (%s)', (now, expected) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(now));
      render(<SiteFooter locale="en" siteName="A" copyrightText="© {year} {name}" />);

      expect(screen.getByTestId('footer-copyright')).toHaveTextContent(`© ${expected} A`);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the default copyright when none is saved', () => {
    render(<SiteFooter locale="en" siteName="Tien Anh" />);

    expect(screen.getByTestId('footer-copyright')).toHaveTextContent(
      `© ${year} Tien Anh. Built, deployed and run by the owner.`,
    );
  });

  it.each([null, '', '   '])('treats %j as the default copyright', (text) => {
    render(<SiteFooter locale="vi" siteName="A" copyrightText={text} />);

    expect(screen.getByTestId('footer-copyright')).toHaveTextContent(
      `© ${year} A. Do chính tôi xây dựng, triển khai và vận hành.`,
    );
    // 16f: a phone never breaks a compound word of the sentence in two.
    for (const word of ['xây\u00a0dựng', 'triển\u00a0khai', 'vận\u00a0hành']) {
      expect(screen.getByTestId('footer-copyright').textContent).toContain(word);
    }
  });

  it('puts the year and the name into the saved text, in one pass', () => {
    render(<SiteFooter locale="en" siteName="Studio {year}" copyrightText="{name} / {year}" />);

    expect(screen.getByTestId('footer-copyright')).toHaveTextContent(`Studio {year} / ${year}`);
  });

  it('shows an attack string as text and never as markup', () => {
    const attack = '<img src=x onerror=alert(1)><script>alert(2)</script> {name}';
    const { container } = render(
      <SiteFooter locale="en" siteName="Tien Anh" copyrightText={attack} />,
    );

    expect(screen.getByTestId('footer-copyright').textContent).toBe(
      '<img src=x onerror=alert(1)><script>alert(2)</script> Tien Anh',
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
  });

  it('keeps the links of the footer', () => {
    render(<SiteFooter locale="vi" siteName="A" copyrightText="x" />);

    expect(screen.getByTestId('footer-privacy')).toHaveAttribute('href', '/vi/privacy');
  });
});

describe('the layouts of the public site', () => {
  const html = async () => renderToStaticMarkup(await RootLayout({ children: <p>content</p> }));

  it('writes the theme of the owner on the root element, in the HTML of the response', async () => {
    serve(look({ public: { theme: 'arc', logo: null } }));

    expect(await html()).toContain('<html lang="vi" data-theme="arc"');
    expect(branding.getPublicBranding).toHaveBeenCalledWith('vi');
  });

  it('uses the default theme when the look cannot be read', async () => {
    expect(await html()).toContain('data-theme="workshop"');
  });

  it('never writes a theme it does not know', async () => {
    serve(look({ public: { theme: 'x"><script>alert(1)</script>', logo: null } }));

    const markup = await html();

    expect(markup).toContain('data-theme="workshop"');
    expect(markup).not.toContain('alert(1)');
  });

  it('keeps the page when the look cannot be read', async () => {
    const markup = await html();

    expect(markup).toContain('<p>content</p>');
  });

  it('declares the favicon of the owner with its size, or leaves the default icon', async () => {
    const favicon = { path: '/api/public/media/f.webp', width: 512, height: 512, alt: null };
    serve(look({ favicon }));

    await expect(generateMetadata()).resolves.toMatchObject({
      icons: { icon: [{ url: '/api/public/media/f.webp', sizes: '512x512' }] },
    });

    serve(look());
    expect((await generateMetadata()).icons).toBeUndefined();

    serve(null);
    expect((await generateMetadata()).icons).toBeUndefined();
  });

  it('draws the logo, the name and the copyright of the owner in the layout of a page', async () => {
    serve(
      look({
        siteName: 'Studio Anh',
        copyrightText: 'Made by {name}',
        logoDisplayMode: 'replacesName',
        public: { theme: 'blueprint', logo: { light: picture('p'), dark: null } },
      }),
    );

    const tree = await LocaleLayout({
      params: Promise.resolve({ locale: 'en' }),
      children: <p>child</p>,
    });
    render(tree);

    expect(screen.getByTestId('brand-logo')).toHaveAttribute('alt', 'Studio Anh');
    expect(screen.getByTestId('footer-copyright')).toHaveTextContent('Made by Studio Anh');
    expect(branding.getPublicBranding).toHaveBeenCalledWith('en');
  });

  it('uses the name of the answer, then the profile, then the default (BR21.4)', () => {
    expect(siteNameOf(null, 'en', look({ siteName: 'From settings' }))).toBe('From settings');
    expect(siteNameOf(null, 'en', null)).toBe('Portfolio');
  });
});

describe('the cache tags of the web (NFR22.13)', () => {
  it('lists branding among the tags the API may announce', () => {
    expect(STATIC_TAGS.has('branding')).toBe(true);
    expect(isKnownTag('branding')).toBe(true);
    expect(isKnownTag('Branding')).toBe(false);
  });
});
