import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CvAction } from '@/components/pages/CvAction';
import { CvDownloadButton, cvUrl, fileNameOf } from '@/components/pages/CvDownloadButton';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink, navItems } from '@/components/layout/SiteHeader';
import { BrandLink, MainNav, TabBar } from '@/components/layout/SiteNav';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { TagFilter } from '@/components/pages/TagFilter';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

beforeEach(() => {
  pathname = '/';
  document.documentElement.className = '';
  document.body.style.overflow = '';
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => vi.unstubAllEnvs());

const items = [
  { id: 'home', path: '/', href: '/', label: 'Home' },
  { id: 'projects', path: '/projects', href: '/projects', label: 'Projects' },
];
const nav = () => (
  <>
    <button type="button">before</button>
    <BrandLink href="/" siteName="Tien Anh" ariaLabel="Tien Anh, home page" />
    <MainNav items={items} />
    <TabBar items={items} />
  </>
);

describe('the header and the bar of tabs', () => {
  it('marks the current page in both lists', () => {
    pathname = '/projects/x';
    render(nav());

    expect(screen.getByTestId('nav-projects')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('tab-projects')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-home')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('tab-home')).not.toHaveAttribute('aria-current');
  });

  it('marks Home only for the home page', () => {
    pathname = '/';
    const view = render(nav());
    expect(screen.getByTestId('nav-home')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-projects')).not.toHaveAttribute('aria-current');

    pathname = '/projects';
    view.rerender(nav());
    expect(screen.getByTestId('nav-projects')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-home')).not.toHaveAttribute('aria-current');
  });

  it('makes the brand a link home: the name of the site, with its own accessible name', () => {
    render(nav());

    const brand = screen.getByTestId('brand');
    expect(brand).toHaveTextContent('Tien Anh');
    expect(brand).toHaveAttribute('aria-label', 'Tien Anh, home page');
    expect(brand).toHaveAttribute('href', '/');
    expect(brand.querySelector('i')).toHaveTextContent('T');
  });

  it('lists every entry as a link, in order, in the menu and in the bar, with no button', () => {
    render(nav());

    for (const list of screen.getAllByRole('list')) {
      expect(
        within(list)
          .getAllByRole('link')
          .map((link) => link.getAttribute('href')),
      ).toEqual(['/', '/projects']);
    }
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull();
  });

  it('gives the bar an icon and a label for each entry', () => {
    render(nav());

    const tab = screen.getByTestId('tab-projects');
    expect(tab.querySelector('svg')).not.toBeNull();
    expect(tab).toHaveTextContent('Projects');
  });

  it('keeps the Tab order of the links', async () => {
    const user = userEvent.setup();
    render(nav());

    await user.tab();
    expect(screen.getByText('before')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('brand')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('nav-home')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('nav-projects')).toHaveFocus();
  });
});

describe('LanguageSwitch', () => {
  it('links to the same page in the other language', () => {
    pathname = '/vi/projects/x';
    render(<LanguageSwitch locale="vi" otherName="English" label="Switch" />);

    const link = screen.getByTestId('language-switch');
    expect(link).toHaveAttribute('href', '/projects/x');
    expect(link).toHaveAttribute('hreflang', 'en');
  });

  it('goes to /vi from the English home page', () => {
    render(<LanguageSwitch locale="en" otherName="Tiếng Việt" label="Switch" />);

    expect(screen.getByTestId('language-switch')).toHaveAttribute('href', '/vi');
  });
});

describe('ThemeToggle', () => {
  const toggle = () => <ThemeToggle label="Colour mode" toDark="Dark" toLight="Light" />;

  it('switches, remembers the choice and reports its state', async () => {
    const user = userEvent.setup();
    render(toggle());
    const button = screen.getByTestId('theme-toggle');

    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem('theme')).toBe('dark');

    await user.click(button);
    await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'));
    expect(document.documentElement).toHaveClass('light');
  });

  it('starts from the mode the head script set', () => {
    document.documentElement.classList.add('dark');
    render(toggle());

    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  it('still works when storage is blocked', async () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const user = userEvent.setup();
    render(toggle());

    await user.click(screen.getByTestId('theme-toggle'));

    expect(document.documentElement).toHaveClass('dark');
    spy.mockRestore();
  });
});

describe('CvDownloadButton', () => {
  const props = {
    lang: 'en' as const,
    label: 'Download',
    loadingLabel: 'Preparing',
    rateLimitedText: 'Too many',
    errorText: 'Failed',
    unavailableText: 'Not yet',
    retryLabel: 'Retry',
  };

  it('builds the address with the language and the campaign', () => {
    expect(cvUrl('vi', null)).toBe('/api/public/cv.pdf?lang=vi');
    expect(cvUrl('en', 'spring')).toBe('/api/public/cv.pdf?lang=en&utm_campaign=spring');
  });

  it('is a real link that works without scripts', () => {
    render(<CvDownloadButton {...props} />);

    expect(screen.getByTestId('cv-download')).toHaveAttribute('href', '/api/public/cv.pdf?lang=en');
  });

  it('shows a message instead of a button when the PDF is unavailable', () => {
    render(<CvDownloadButton {...props} unavailable />);

    expect(screen.queryByTestId('cv-download')).toBeNull();
    expect(screen.getByTestId('cv-download-unavailable')).toHaveTextContent('Not yet');
  });

  describe('with scripts', () => {
    const click = async () => {
      await act(async () => {
        fireEvent.click(screen.getByTestId('cv-download'));
      });
    };

    beforeEach(() => {
      URL.createObjectURL = vi.fn(() => 'blob:x');
      URL.revokeObjectURL = vi.fn();
    });

    it('downloads in place with the campaign of the visit and the name from the header', async () => {
      sessionStorage.setItem('utm_campaign', 'spring');
      const fetchMock = vi.fn().mockResolvedValue(
        new Response('%PDF', {
          status: 200,
          headers: { 'Content-Disposition': 'attachment; filename="a-cv-en.pdf"' },
        }),
      );
      vi.stubGlobal('fetch', fetchMock);
      const names: string[] = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        names.push(this.download);
      });
      render(<CvDownloadButton {...props} />);

      await click();

      expect(fetchMock.mock.calls[0][0]).toBe('/api/public/cv.pdf?lang=en&utm_campaign=spring');
      expect(names).toEqual(['a-cv-en.pdf']);
      expect(screen.getByTestId('cv-download')).toHaveTextContent('Download');
    });

    it.each([
      [429, 'Too many'],
      [500, 'Failed'],
    ])('shows the message for a %s and offers to try again', async (status, text) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status })));
      render(<CvDownloadButton {...props} />);

      await click();

      expect(screen.getByTestId('cv-download-message')).toHaveTextContent(text);
      expect(screen.getByTestId('cv-download')).toHaveTextContent('Retry');
    });

    it('shows the unavailable message for a 404', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
      render(<CvDownloadButton {...props} />);

      await click();

      expect(screen.getByTestId('cv-download-unavailable')).toBeInTheDocument();
    });

    it('shows an error when the network fails', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
      render(<CvDownloadButton {...props} />);

      await click();

      expect(screen.getByTestId('cv-download-message')).toHaveTextContent('Failed');
    });

    it('leaves a click with a modifier key to the browser', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      render(<CvDownloadButton {...props} />);

      fireEvent.click(screen.getByTestId('cv-download'), { ctrlKey: true });

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('takes the campaign from the address first', async () => {
      window.history.pushState({}, '', '/?utm_campaign=fromurl');
      sessionStorage.setItem('utm_campaign', 'stored');
      const fetchMock = vi.fn().mockResolvedValue(new Response('%PDF'));
      vi.stubGlobal('fetch', fetchMock);
      render(<CvDownloadButton {...props} />);

      await click();

      expect(fetchMock.mock.calls[0][0]).toContain('utm_campaign=fromurl');
      window.history.pushState({}, '', '/');
    });
  });

  it('reads the file name of a header', () => {
    expect(fileNameOf('attachment; filename="x.pdf"')).toBe('x.pdf');
    expect(fileNameOf('attachment; filename="../x.pdf"')).toBeNull();
    expect(fileNameOf(null)).toBeNull();
  });
});

describe('CvAction', () => {
  it('offers the language of the page, the other language, or nothing', () => {
    const { rerender } = render(<CvAction locale="vi" availability={{ en: true, vi: true }} />);
    expect(screen.getByTestId('cv-download')).toHaveAttribute(
      'href',
      expect.stringContaining('lang=vi'),
    );

    rerender(<CvAction locale="vi" availability={{ en: true, vi: false }} />);
    expect(screen.getByTestId('cv-download')).toHaveAttribute(
      'href',
      expect.stringContaining('lang=en'),
    );

    rerender(<CvAction locale="vi" availability={{ en: false, vi: false }} />);
    expect(screen.queryByTestId('cv-download')).toBeNull();
    expect(screen.getByTestId('cv-download-none')).toBeInTheDocument();

    rerender(<CvAction locale="en" availability={null} />);
    expect(screen.getByTestId('cv-download')).toHaveAttribute(
      'href',
      expect.stringContaining('lang=en'),
    );
  });
});

describe('TagFilter', () => {
  it('links every tag and marks the selected one', () => {
    render(<TagFilter locale="vi" tags={['a', 'b c']} selected="a" />);

    expect(screen.getByTestId('tag-a')).toHaveAttribute('aria-current', 'true');
    expect(screen.getByTestId('tag-a')).toHaveAttribute('href', '/vi/projects');
    expect(screen.getByTestId('tag-b c')).toHaveAttribute('href', '/vi/projects?tag=b%20c');
    expect(screen.getByTestId('tag-all')).toHaveAttribute('href', '/vi/projects');
    expect(screen.getByTestId('tag-all')).not.toHaveAttribute('aria-current');
  });

  it('draws nothing without tags', () => {
    expect(
      render(<TagFilter locale="en" tags={[]} selected={null} />).container,
    ).toBeEmptyDOMElement();
  });
});

describe('error and notice pages', () => {
  it('shows the 404 with ways out, in the language', () => {
    render(<ErrorPage locale="vi" kind="not-found" />);

    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/vi');
    expect(screen.getByTestId('not-found-projects')).toHaveAttribute('href', '/vi/projects');
  });

  it('shows the temporary-failure notice without links', () => {
    render(<ErrorPage locale="en" kind="unavailable" />);

    expect(screen.getByTestId('unavailable')).toBeInTheDocument();
    expect(screen.queryByTestId('not-found-home')).toBeNull();
  });

  it('says the item has no text in the language and links the other language and the list', () => {
    render(<LanguageNotice locale="vi" path="/projects/x" listPath="/projects" existsInOther />);

    expect(screen.getByTestId('notice-other-language')).toHaveAttribute('href', '/projects/x');
    expect(screen.getByTestId('notice-list')).toHaveAttribute('href', '/vi/projects');
  });

  it('does not link a language the item lacks', () => {
    render(<LanguageNotice locale="en" path="/privacy" listPath="/" existsInOther={false} />);

    expect(screen.queryByTestId('notice-other-language')).toBeNull();
  });
});

describe('header and footer', () => {
  it('offers blog and contact only when their features are on', () => {
    expect(navItems('en').map((item) => item.id)).toEqual(['home', 'projects', 'cv']);
    vi.stubEnv('FEATURE_BLOG', '1');
    vi.stubEnv('FEATURE_CONTACT', '1');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');

    expect(navItems('vi').map((item) => item.href)).toEqual([
      '/vi',
      '/vi/projects',
      '/vi/cv',
      '/vi/blog',
      '/vi/contact',
    ]);
  });

  it('draws the skip link, the brand and the tools', () => {
    render(
      <>
        <SkipLink locale="en" />
        <SiteHeader locale="en" siteName="Tien Anh" />
      </>,
    );

    expect(screen.getByTestId('skip-link')).toHaveAttribute('href', '#content');
    expect(screen.getByTestId('brand')).toHaveAttribute('href', '/');
    expect(screen.getByTestId('site-header')).toBeInTheDocument();
    expect(screen.getByTestId('tab-bar')).toBeInTheDocument();
    expect(screen.getByTestId('language-switch')).toBeInTheDocument();
    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument();
  });

  it('always links the privacy policy and the feed only when on', () => {
    const { rerender } = render(<SiteFooter locale="vi" siteName="A" />);
    expect(screen.getByTestId('footer-privacy')).toHaveAttribute('href', '/vi/privacy');
    expect(screen.queryByTestId('footer-rss')).toBeNull();

    vi.stubEnv('FEATURE_RSS', 'true');
    rerender(<SiteFooter locale="vi" siteName="A" />);
    expect(screen.getByTestId('footer-rss')).toBeInTheDocument();
  });
});
