import { act } from '@testing-library/react';

type Listener = (event: MediaQueryListEvent) => void;

/** A controllable `matchMedia` for jsdom: the wide screen query (1024 px) and the dark scheme query. */
export function installMedia(initial: { wide: boolean; dark?: boolean }) {
  const values: Record<'wide' | 'dark', boolean> = {
    wide: initial.wide,
    dark: initial.dark ?? false,
  };
  const listeners: Record<'wide' | 'dark', Set<Listener>> = { wide: new Set(), dark: new Set() };
  const kind = (query: string) => (query.includes('min-width') ? 'wide' : 'dark');

  window.matchMedia = ((query: string) => {
    const which = kind(query);
    return {
      get matches() {
        return values[which];
      },
      media: query,
      addEventListener: (_: string, listener: Listener) => listeners[which].add(listener),
      removeEventListener: (_: string, listener: Listener) => listeners[which].delete(listener),
    };
  }) as unknown as typeof window.matchMedia;

  return {
    setWide(next: boolean) {
      values.wide = next;
      act(() =>
        listeners.wide.forEach((listener) => listener({ matches: next } as MediaQueryListEvent)),
      );
    },
    uninstall() {
      // @ts-expect-error jsdom has no matchMedia, so the tests remove their own.
      delete window.matchMedia;
    },
  };
}
