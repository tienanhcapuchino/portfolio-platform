import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CvAction } from '@/components/pages/CvAction';
import { CvDownloadButton, cvUrl, fileNameOf } from '@/components/pages/CvDownloadButton';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { LanguageNotice } from '@/components/layout/LanguageNotice';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader, SkipLink, navItems } from '@/components/layout/SiteHeader';
import { SiteNav } from '@/components/layout/SiteNav';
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
    <SiteNav items={items} navLabel="Main" menuLabel="Menu" closeLabel="Close" />
  </>
);

describe('SiteNav', () => {
  it('marks the current page', () => {
    pathname = '/projects/x';
    render(nav());

    expect(screen.getByTestId('nav-projects')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-home')).not.toHaveAttribute('aria-current');
  });

  it('opens and closes with the button, holding the page still while open', async () => {
    const user = userEvent.setup();
    render(nav());
    const button = screen.getByTestId('menu-button');

    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAccessibleName('Close');
    expect(document.body.style.overflow).toBe('hidden');
    expect(screen.getByTestId('nav-home')).toHaveFocus();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on Escape and gives the focus back to the button', async () => {
    const user = userEvent.setup();
    render(nav());
    await user.click(screen.getByTestId('menu-button'));

    await user.keyboard('{Escape}');

    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('menu-button')).toHaveFocus();
  });

  it('closes on a click outside and on a link', async () => {
    const user = userEvent.setup();
    render(nav());
    await user.click(screen.getByTestId('menu-button'));
    fireEvent.mouseDown(screen.getByText('before'));
    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByTestId('menu-button'));
    fireEvent.mouseDown(screen.getByTestId('nav-home'));
    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByTestId('nav-home'));
    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps the focus inside while open', async () => {
    const user = userEvent.setup();
    render(nav());
    await user.click(screen.getByTestId('menu-button'));

    await user.tab({ shift: true });
    expect(screen.getByTestId('menu-button')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByTestId('nav-projects')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('menu-button')).toHaveFocus();
  });

  it('closes when the page changes', async () => {
    const user = userEvent.setup();
    const view = render(nav());
    await user.click(screen.getByTestId('menu-button'));

    pathname = '/projects';
    view.rerender(nav());

    expect(screen.getByTestId('menu-button')).toHaveAttribute('aria-expanded', 'false');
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
    expect(screen.getByTestId('tag-clear')).toBeInTheDocument();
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
