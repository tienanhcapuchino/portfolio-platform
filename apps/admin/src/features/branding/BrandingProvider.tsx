import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { PublicBranding } from '@portfolio/api-client';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import type { ThemeId } from '@portfolio/design-tokens';
import { apiBaseOf, readPublicBranding, themeOf } from './publicBranding';

export interface BrandingContext {
  /** The public look of the site; null while it is read and whenever it cannot be read: the defaults then apply (BR27.2). */
  readonly branding: PublicBranding | null;
  /** Where the images of the library are served (the API origin). */
  readonly imageBase: string;
  /**
   * The colour set of the admin: the one just saved while the saved answer is known, else the one read. It does not fall
   * back to the default when a re-read fails or is stale (U15, fix of the admin theme that did not follow a save).
   */
  readonly adminTheme: ThemeId;
  /**
   * Reads it again from the server, past the cache of the browser: after a save, so the sidebar changes at once. With
   * the themes of the answer of the save, the colours change that instant instead of waiting for the read.
   */
  readonly refresh: (saved?: SavedThemes) => void;
}

/** The two theme codes the answer of a save carries. */
export interface SavedThemes {
  readonly publicTheme: string;
  readonly adminTheme: string;
}

const NONE: BrandingContext = {
  branding: null,
  imageBase: '',
  adminTheme: themeOf(null),
  refresh: () => undefined,
};

const Context = createContext<BrandingContext>(NONE);

/**
 * Reads the public look of the site once for the session and shares it with the sidebar, the sign-in page and the
 * theme of the app (one read for the three places, BR27.1). It starts at once and changes nothing the owner is doing:
 * the sign-in page is drawn with the defaults and takes the values when they come. It reads again when the language
 * changes (the name falls back to the profile in that language) and on `refresh`.
 */
export function BrandingProvider({
  config,
  children,
}: {
  config: RuntimeConfig;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const [branding, setBranding] = useState<BrandingContext['branding']>(null);
  const [reads, setReads] = useState(0);
  // The themes of the last save. They stand until a read gives the same ones, so a read that is late, stale (a cache
  // between the browser and the API may keep the old answer for 60 s) or failed cannot put the old colours back.
  const [saved, setSaved] = useState<SavedThemes | null>(null);

  useEffect(() => {
    let current = true;
    void readPublicBranding(config, lang, { fresh: reads > 0 }).then((value) => {
      if (current) {
        setBranding(value);
        setSaved((pinned) =>
          pinned && value && themeOf(value.admin) === pinned.adminTheme ? null : pinned,
        );
      }
    });
    return () => {
      current = false;
    };
  }, [config, lang, reads]);

  const refresh = useCallback((next?: SavedThemes) => {
    if (next) {
      setSaved(next);
    }
    setReads((count) => count + 1);
  }, []);
  const imageBase = useMemo(() => apiBaseOf(config), [config]);
  const adminTheme = saved ? themeOf({ theme: saved.adminTheme }) : themeOf(branding?.admin);
  const value = useMemo<BrandingContext>(
    () => ({ branding, imageBase, adminTheme, refresh }),
    [branding, imageBase, adminTheme, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The shared public look; without a provider it is the defaults, so a component can be drawn alone. */
export function useBranding(): BrandingContext {
  return useContext(Context);
}
