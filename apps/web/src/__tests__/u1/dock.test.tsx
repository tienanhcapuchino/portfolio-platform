import { render, screen, within } from '@testing-library/react';
import { DockNav } from '@/components/layout/DockNav';
import { SiteHeader } from '@/components/layout/SiteHeader';

let pathname = '/';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

beforeEach(() => {
  pathname = '/';
  document.documentElement.className = '';
});
afterEach(() => vi.unstubAllEnvs());

const flags = (contact: boolean, blog: boolean) => {
  vi.stubEnv('FEATURE_CONTACT', contact ? 'true' : 'false');
  vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
  vi.stubEnv('FEATURE_BLOG', blog ? 'true' : 'false');
};

const idsOf = () =>
  within(screen.getByRole('navigation'))
    .getAllByRole('link')
    .map((link) => link.getAttribute('data-testid'));

describe('SiteHeader as a dock (FR3.1, FR3.2, FR3.4)', () => {
  it.each([
    [false, false, ['brand', 'nav-projects', 'nav-cv']],
    [true, false, ['brand', 'nav-projects', 'nav-cv', 'nav-contact']],
    [false, true, ['brand', 'nav-projects', 'nav-cv']],
    [true, true, ['brand', 'nav-projects', 'nav-cv', 'nav-contact']],
  ])('with contact=%s and blog=%s has the entries %j and never Blog', (contact, blog, expected) => {
    flags(contact, blog);
    render(<SiteHeader locale="en" siteName="Tien Anh" />);

    // The two tools (language, colour mode) follow the entries inside the same navigation.
    expect(idsOf()).toEqual([...expected, 'language-switch']);
    expect(screen.queryByTestId('nav-blog')).toBeNull();
  });

  it('points Contact to the page of the language', () => {
    flags(true, false);
    render(<SiteHeader locale="vi" siteName="Tiến Anh" />);

    expect(screen.getByTestId('nav-contact')).toHaveAttribute('href', '/vi/contact');
    expect(screen.getByTestId('nav-projects')).toHaveAttribute('href', '/vi/projects');
  });

  it('is a header with the test id of the old header and no attribute set by the script', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" />);

    const header = screen.getByTestId('site-header');
    expect(header.tagName).toBe('HEADER');
    expect(header).toHaveClass('site-dock');
    expect(header).not.toHaveAttribute('data-hidden');
    expect(header).not.toHaveAttribute('inert');
  });

  it('has one labelled navigation that holds the links and the tools', () => {
    render(<SiteHeader locale="vi" siteName="Tiến Anh" />);

    const navigation = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    expect(within(navigation).getByTestId('brand')).toBeInTheDocument();
    expect(within(navigation).getByTestId('language-switch')).toBeInTheDocument();
    expect(within(navigation).getByTestId('theme-toggle')).toBeInTheDocument();
  });

  it('writes the name of the site in the brand link and keeps its accessible name', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" />);

    const brand = screen.getByTestId('brand');
    expect(brand).toHaveTextContent('Tien Anh');
    expect(brand).toHaveAccessibleName('Tien Anh - Home page');
  });

  it('has the language link to the other language and the colour mode button', () => {
    pathname = '/projects';
    render(<SiteHeader locale="en" siteName="Tien Anh" />);

    const language = screen.getByTestId('language-switch');
    expect(language).toHaveAttribute('href', '/vi/projects');
    expect(language).toHaveTextContent('VI');
    expect(language).toHaveAccessibleName(/Tiếng Việt/);
    // The visible code is part of the accessible name (WCAG 2.5.3 Label in Name).
    expect(language).toHaveAccessibleName(/: VI$/);
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('aria-pressed', 'false');
  });

  it('hides the icons from assistive technology', () => {
    render(<SiteHeader locale="en" siteName="Tien Anh" />);

    const icons = document.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThanOrEqual(4);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });
});

describe('DockNav (FR3.1, FR3.2)', () => {
  const entry = (id: string, path: string, label: string) => ({
    id,
    path,
    label,
    href: path,
  });

  it('shows only the list and throws nothing when there are no entries', () => {
    expect(() =>
      render(<DockNav items={[]} siteName="Tien Anh" homeAriaLabel="Tien Anh - Home" />),
    ).not.toThrow();

    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('gives an entry it has no icon for a plain one and the label it was given', () => {
    render(
      <DockNav
        items={[entry('other', '/other', 'Other')]}
        siteName="Tien Anh"
        homeAriaLabel="Tien Anh - Home"
      />,
    );

    expect(screen.getByTestId('nav-other')).toHaveTextContent('Other');
    expect(screen.getByTestId('nav-other').querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('draws a different icon for each known entry', () => {
    render(
      <DockNav
        items={[
          entry('home', '/', 'Home'),
          entry('projects', '/projects', 'Projects'),
          entry('cv', '/cv', 'CV'),
          entry('contact', '/contact', 'Contact'),
        ]}
        siteName="Tien Anh"
        homeAriaLabel="Tien Anh - Home"
      />,
    );

    const shapes = ['brand', 'nav-projects', 'nav-cv', 'nav-contact'].map(
      (id) => screen.getByTestId(id).querySelector('svg')?.innerHTML,
    );
    expect(new Set(shapes).size).toBe(4);
  });

  it('keeps the text of the Home entry in the page and the current page marked', () => {
    pathname = '/cv';
    render(
      <DockNav
        items={[entry('home', '/', 'Home'), entry('cv', '/cv', 'CV')]}
        siteName="Tien Anh"
        homeAriaLabel="Tien Anh - Home"
      />,
    );

    expect(screen.getByTestId('brand').querySelector('.dock-label')).toHaveTextContent('Tien Anh');
    expect(screen.getByTestId('nav-cv')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('brand')).not.toHaveAttribute('aria-current');
  });

  it('marks the language prefixed page of a Vietnamese visitor', () => {
    pathname = '/vi/projects';
    render(
      <DockNav
        items={[entry('projects', '/projects', 'Dự án')]}
        siteName="Tiến Anh"
        homeAriaLabel="Tiến Anh - Trang chủ"
      />,
    );

    expect(screen.getByTestId('nav-projects')).toHaveAttribute('aria-current', 'page');
  });
});
