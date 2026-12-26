import type { ProjectSummary } from '@portfolio/api-client';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageSwitch } from '@/components/layout/LanguageSwitch';
import { ProjectIndex } from '@/components/pages/ProjectsParts';
import CommandPaletteDialog from '@/components/palette/CommandPaletteDialog';
import { paletteStore } from '@/components/palette/palette-store';

let pathname = '/projects';
vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const projects = [
  {
    slug: 'a',
    title: { en: 'A', vi: 'A' },
    place: null,
    period: null,
    metrics: [],
    tags: ['React'],
  },
] as unknown as ProjectSummary[];

const labels = {
  allTitle: 'All',
  otherTitle: 'Other',
  filter: 'Filter',
  all: 'All',
  count: '{shown}/{total}',
};

function list(locale: 'en' | 'vi', initialTag: string | null = null) {
  pathname = locale === 'en' ? '/projects' : '/vi/projects';
  return render(
    <>
      <LanguageSwitch locale={locale} otherName="other" label="Switch" />
      <ProjectIndex
        locale={locale}
        projects={projects}
        featured={[]}
        labels={labels}
        initialTag={initialTag}
      />
    </>,
  );
}

const switchHref = () => screen.getByTestId('language-switch').getAttribute('href');
const settle = () => act(() => vi.advanceTimersByTime(1));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
});

describe.each([
  ['en', '/projects', '/vi/projects'],
  ['vi', '/vi/projects', '/projects'],
] as const)('the filter of the projects in the address (10b, %s)', (locale, here, there) => {
  it('writes the choice without a new history entry, and the language link keeps it', () => {
    window.history.replaceState(null, '', here);
    list(locale);
    const entries = window.history.length;
    expect(switchHref()).toBe(there);

    fireEvent.click(screen.getByTestId('tag-React'));
    expect(window.location.search).toBe('?tag=React');
    expect(switchHref()).toBe(`${there}?tag=React`);
    expect(window.history.length).toBe(entries);

    fireEvent.click(screen.getByTestId('tag-all'));
    expect(window.location.search).toBe('');
    expect(switchHref()).toBe(there);
  });

  it('follows the address after a reload, and after a step back or forward', () => {
    window.history.replaceState(null, '', `${here}?tag=React`);
    list(locale, 'React');
    settle();
    expect(screen.getByTestId('tag-React')).toHaveAttribute('aria-pressed', 'true');

    act(() => {
      window.history.replaceState(null, '', `${here}?tag=Docker`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.getByTestId('tag-Docker')).toHaveAttribute('aria-pressed', 'true');
    expect(switchHref()).toBe(`${there}?tag=Docker`);
  });

  it('drops a tag it does not know', () => {
    window.history.replaceState(null, '', `${here}?tag=nope`);
    list(locale, 'nope');
    settle();

    expect(window.location.search).toBe('');
    expect(switchHref()).toBe(there);
    expect(screen.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('the chosen command of the palette stays in sight (W4)', () => {
  it('scrolls the list as little as it takes, on each move and after a search', () => {
    const scrolled: [string, unknown][] = [];
    Element.prototype.scrollIntoView = function (options?: boolean | ScrollIntoViewOptions) {
      scrolled.push([this.textContent ?? '', options]);
    };
    const messages = new Proxy({}, { get: (_, key) => String(key) }) as never;
    paletteStore.set(true);
    render(
      <CommandPaletteDialog
        locale="en"
        messages={messages}
        projects={[]}
        pages={[
          { label: 'Home', href: '/' },
          { label: 'CV', href: '/cv' },
        ]}
        links={[]}
        email={null}
        cvLang={null}
      />,
    );
    const input = screen.getByRole('combobox');

    // Up from the first command goes round to the last one.
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(scrolled.at(-1)).toEqual(['switchLanguage', { block: 'nearest' }]);
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: 'cv' } });
    expect(scrolled.at(-1)?.[0]).toBe('CV');

    act(() => paletteStore.set(false));
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });
});
