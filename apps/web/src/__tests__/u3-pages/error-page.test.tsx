import { render, screen } from '@testing-library/react';
import { ErrorPage } from '@/components/layout/ErrorPage';

const requestHeaders = vi.hoisted(() => ({ values: new Map<string, string>() }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => requestHeaders.values.get(name) ?? null }),
}));

import RootNotFound from '@/app/not-found';

beforeEach(() => requestHeaders.values.clear());

describe('ErrorPage not-found (FR3.6)', () => {
  it('has one h1, the big 404, and two buttons', () => {
    render(<ErrorPage locale="en" kind="not-found" />);

    const page = screen.getByTestId('not-found');
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('.n')).toHaveTextContent('404');
    expect(page.querySelector('.n i')).toHaveTextContent('0');
    expect(screen.getByTestId('not-found-home')).toHaveClass('btn', 'primary');
    expect(screen.getByTestId('not-found-projects')).toHaveClass('btn');
    expect(screen.getByTestId('not-found-projects')).not.toHaveClass('primary');
  });

  it('links the buttons to the home page and the list of the English site', () => {
    render(<ErrorPage locale="en" kind="not-found" />);

    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/');
    expect(screen.getByTestId('not-found-projects')).toHaveAttribute('href', '/projects');
  });

  it('links the buttons inside the Vietnamese tree', () => {
    render(<ErrorPage locale="vi" kind="not-found" />);

    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/vi');
    expect(screen.getByTestId('not-found-projects')).toHaveAttribute('href', '/vi/projects');
  });
});

describe('ErrorPage unavailable (FR3.6)', () => {
  it('shows the notice with the 503 code and no action', () => {
    render(<ErrorPage locale="en" kind="unavailable" />);

    const page = screen.getByTestId('unavailable');
    expect(page.querySelector('.error-code')).toHaveTextContent('503');
    expect(page.querySelector('.error-code')).toHaveAttribute('aria-hidden', 'true');
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelector('a')).toBeNull();
    expect(page.querySelector('ul')).toBeNull();
  });
});

describe('root 404 (FR3.6)', () => {
  it('is the page alone: only the way back, no footer, a main area with the content id', async () => {
    requestHeaders.values.set('x-locale', 'vi');
    const { container } = render(await RootNotFound());

    const main = container.querySelector('main#content');
    expect(main).not.toBeNull();
    expect(main).toContainElement(screen.getByTestId('not-found'));
    expect(
      Array.from(container.querySelectorAll('nav')).every((nav) => nav.matches('.crumbs')),
    ).toBe(true);
    expect(container.querySelector('footer')).toBeNull();
    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/vi');
  });

  it('falls back to English when the language is unknown', async () => {
    requestHeaders.values.set('x-locale', 'fr');
    render(await RootNotFound());

    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/');
  });
});
