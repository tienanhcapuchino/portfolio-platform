import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useBranding } from '@/features/branding/BrandingProvider';
import { themeOf } from '@/features/branding/publicBranding';
import { useI18n } from '@/i18n/I18nProvider';
import { THEME_KEY, readTheme, writeTheme } from '@/lib/browserStorage';
import type { ThemeChoice } from '@/lib/browserStorage';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export interface Theme {
  /** The theme in use: the remembered choice, else the one of the operating system (BR29.1). */
  theme: ThemeChoice;
  toggle: () => void;
}

const ThemeContext = createContext<Theme | null>(null);

function systemIsDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

/**
 * Keeps the `light` or `dark` class on `<html>` (the design tokens key on it). `public/theme-init.js` sets
 * the same class before the bundle; this provider keeps it right when the system changes, when the owner
 * toggles and when another tab changes the choice (BR29.1).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ThemeChoice | null>(() => readTheme());
  const [dark, setDark] = useState<boolean>(() => systemIsDark());
  const theme: ThemeChoice = choice ?? (dark ? 'dark' : 'light');

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia(DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_KEY || event.key === null) {
        setChoice(readTheme());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme]);

  // The colour set the owner chose for the admin (U11): only a known id is written, and it is a value of the
  // attribute that the design tokens key on, never CSS (BR24.4). The light/dark choice above is not touched.
  const { branding } = useBranding();
  const colourSet = themeOf(branding?.admin);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', colourSet);
  }, [colourSet]);

  const toggle = useCallback(() => {
    const next: ThemeChoice = theme === 'dark' ? 'light' : 'dark';
    writeTheme(next);
    setChoice(next);
  }, [theme]);

  const value = useMemo<Theme>(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme needs a ThemeProvider above it.');
  }
  return value;
}

/** The light/dark button of the header; its label names the theme it switches to. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const { t } = useI18n();
  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark');

  return (
    <Button
      variant="ghost"
      aria-label={label}
      title={label}
      data-testid="theme-toggle"
      data-theme={theme}
      className="min-w-10 px-2"
      onClick={toggle}
    >
      <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
    </Button>
  );
}
