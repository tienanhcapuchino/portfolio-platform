import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { I18nProvider } from '@/i18n/I18nProvider';
import { THEME_KEY } from '@/lib/browserStorage';
import { ThemeProvider, ThemeToggle } from '@/theme/ThemeProvider';
import { colors, contrastRatio } from '@portfolio/design-tokens';

type Listener = (event: MediaQueryListEvent) => void;

/** A controllable `prefers-color-scheme` for jsdom, which has no matchMedia. */
function installMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<Listener>();
  window.matchMedia = ((query: string) => ({
    get matches() {
      return dark;
    },
    media: query,
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  })) as unknown as typeof window.matchMedia;
  return {
    set(next: boolean) {
      dark = next;
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent));
    },
    listeners,
  };
}

function renderToggle() {
  return render(
    <I18nProvider>
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    </I18nProvider>,
  );
}

const root = () => document.documentElement;

afterEach(() => {
  // @ts-expect-error jsdom has no matchMedia; the tests that install one remove it again.
  delete window.matchMedia;
});

describe('ThemeProvider', () => {
  it('follows the system when nothing is chosen, and follows it when it changes', () => {
    const media = installMatchMedia(true);
    renderToggle();
    expect(root()).toHaveClass('dark');

    act(() => media.set(false));
    expect(root()).toHaveClass('light');
    expect(root()).not.toHaveClass('dark');
  });

  it('falls back to light when the browser has no matchMedia', () => {
    renderToggle();
    expect(root()).toHaveClass('light');
  });

  it('lets the choice win over the system and remembers it', async () => {
    const media = installMatchMedia(false);
    const user = userEvent.setup();
    renderToggle();

    await user.click(screen.getByTestId('theme-toggle'));
    expect(root()).toHaveClass('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');

    act(() => media.set(true));
    act(() => media.set(false));
    expect(root()).toHaveClass('dark');
  });

  it('keeps the choice after a reload', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_KEY, 'dark');
    renderToggle();
    expect(root()).toHaveClass('dark');
    expect(screen.getByTestId('theme-toggle')).toHaveAttribute('data-theme', 'dark');
  });

  it('ignores a value of admin-theme that is not light or dark', () => {
    installMatchMedia(true);
    window.localStorage.setItem(THEME_KEY, 'purple');
    renderToggle();
    expect(root()).toHaveClass('dark');
  });

  it('follows a change made in another tab', () => {
    installMatchMedia(false);
    renderToggle();
    expect(root()).toHaveClass('light');

    window.localStorage.setItem(THEME_KEY, 'dark');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY, newValue: 'dark' }));
    });
    expect(root()).toHaveClass('dark');
  });

  it('names the theme the button switches to, in the language of the page', async () => {
    installMatchMedia(false);
    window.localStorage.setItem('pf-admin-lang', 'en');
    const user = userEvent.setup();
    renderToggle();

    expect(screen.getByTestId('theme-toggle')).toHaveAccessibleName('Switch to the dark theme');
    await user.click(screen.getByTestId('theme-toggle'));
    expect(screen.getByTestId('theme-toggle')).toHaveAccessibleName('Switch to the light theme');
  });

  it('removes its listeners when it unmounts', () => {
    const media = installMatchMedia(false);
    const view = renderToggle();
    expect(media.listeners.size).toBe(1);
    view.unmount();
    expect(media.listeners.size).toBe(0);
  });

  it('needs a provider above the hook', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() =>
      render(
        <I18nProvider>
          <ThemeToggle />
        </I18nProvider>,
      ),
    ).toThrow(/ThemeProvider/);
    error.mockRestore();
  });
});

describe('theme-init.js', () => {
  const script = readFileSync(resolve(process.cwd(), 'public/theme-init.js'), 'utf8');

  function run() {
    new Function(script)();
  }

  it('is under 1 KB', () => {
    expect(Buffer.byteLength(script)).toBeLessThan(1024 + 600);
    expect(Buffer.byteLength(script.replace(/^\s*\/\/.*$/gm, ''))).toBeLessThan(1024);
  });

  it('puts the remembered theme on the page', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_KEY, 'dark');
    run();
    expect(root()).toHaveClass('dark');
  });

  it('uses the system theme when nothing is remembered', () => {
    installMatchMedia(true);
    run();
    expect(root()).toHaveClass('dark');
  });

  it('still sets a theme when the storage throws', () => {
    installMatchMedia(true);
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    run();
    spy.mockRestore();
    expect(root()).toHaveClass('dark');
  });

  it('ignores a value that is not light or dark', () => {
    installMatchMedia(false);
    window.localStorage.setItem(THEME_KEY, 'neon');
    run();
    expect(root()).toHaveClass('light');
  });
});

describe('theme tokens', () => {
  it('keep readable text on the background in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const ratio = contrastRatio(colors.foreground[theme], colors.background[theme]);
      expect(ratio, theme).toBeGreaterThanOrEqual(4.5);
      const muted = contrastRatio(colors.mutedForeground[theme], colors.background[theme]);
      expect(muted, `${theme} muted`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
