import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { NavProgress } from '@/components/layout/NavProgress';
import { MainNav, TabBar, type NavItem } from '@/components/layout/SiteNav';
import { SiteNavigation } from '@/components/layout/SiteNavigation';
import { navPending } from '@/components/layout/nav-pending';

const address = vi.hoisted(() => ({ path: '/' }));
const router = vi.hoisted(() => ({ push: vi.fn(), prefetch: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => address.path,
  useRouter: () => router,
}));

const items: NavItem[] = [
  { id: 'home', path: '/', href: '/', label: 'Home' },
  { id: 'projects', path: '/projects', href: '/projects', label: 'Projects' },
];

const page = () => (
  <>
    <SiteNavigation />
    <MainNav items={items} />
    <TabBar items={items} />
    <NavProgress />
  </>
);

const current = (id: string) => screen.getByTestId(id).getAttribute('aria-current');

beforeEach(() => {
  address.path = '/';
  router.push.mockClear();
  router.prefetch.mockClear();
});
afterEach(() => {
  act(() => navPending.set(null));
});

describe('the answer of the menu to a press (V16.1)', () => {
  it('marks the pressed entry at once, in the header and in the tab bar, until the page is there', () => {
    const { rerender } = render(page());
    // A push that has not come back yet: the address is still the old one.
    router.push.mockImplementation(() => undefined);

    act(() => navPending.set('/projects'));

    expect(current('nav-projects')).toBe('page');
    expect(current('tab-projects')).toBe('page');
    expect(current('nav-home')).toBeNull();

    address.path = '/projects';
    rerender(page());
    expect(navPending.get()).toBeNull();
    expect(current('nav-projects')).toBe('page');
  });

  it('asks the router for the page of a plain click', () => {
    render(page());

    fireEvent.click(screen.getByTestId('nav-projects'));

    expect(router.push).toHaveBeenCalledWith('/projects', { scroll: true });
  });

  it('has the bar while a page is on its way, out of sight for the first 150 ms', () => {
    render(<NavProgress />);
    expect(screen.queryByTestId('nav-progress')).toBeNull();

    act(() => navPending.set('/projects'));
    expect(screen.getByTestId('nav-progress')).toHaveAttribute('aria-hidden', 'true');
    // jsdom runs no animation: the wait is a rule of the stylesheet.
    const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8');
    expect(css).toMatch(
      /\.nav-progress \{[^}]*opacity: 0;[^}]*nav-progress-shown 1ms linear 150ms forwards/,
    );

    act(() => navPending.set(null));
    expect(screen.queryByTestId('nav-progress')).toBeNull();
  });
});

describe('fetching a page ahead (V16.3)', () => {
  it('asks once for each address, on a pointer, a touch or the focus of a link of the site', () => {
    render(page());
    const projects = screen.getByTestId('nav-projects');

    fireEvent.pointerEnter(projects);
    fireEvent.touchStart(projects);
    fireEvent.focusIn(screen.getByTestId('tab-projects'));
    expect(router.prefetch).toHaveBeenCalledTimes(1);
    expect(router.prefetch).toHaveBeenCalledWith('/projects');

    fireEvent.focusIn(screen.getByTestId('nav-home'));
    expect(router.prefetch).toHaveBeenLastCalledWith('/');
    expect(router.prefetch).toHaveBeenCalledTimes(2);
  });
});
