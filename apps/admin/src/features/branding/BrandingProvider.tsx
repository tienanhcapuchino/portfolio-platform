import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { PublicBranding } from '@portfolio/api-client';
import { useI18n } from '@/i18n/I18nProvider';
import type { RuntimeConfig } from '@/lib/config';
import { apiBaseOf, readPublicBranding } from './publicBranding';

export interface BrandingContext {
  /** The public look of the site; null while it is read and whenever it cannot be read: the defaults then apply (BR27.2). */
  readonly branding: PublicBranding | null;
  /** Where the images of the library are served (the API origin). */
  readonly imageBase: string;
  /** Reads it again from the server, past the cache of the browser: after a save, so the sidebar changes at once. */
  readonly refresh: () => void;
}

const NONE: BrandingContext = { branding: null, imageBase: '', refresh: () => undefined };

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

  useEffect(() => {
    let current = true;
    void readPublicBranding(config, lang, { fresh: reads > 0 }).then((value) => {
      if (current) {
        setBranding(value);
      }
    });
    return () => {
      current = false;
    };
  }, [config, lang, reads]);

  const refresh = useCallback(() => setReads((count) => count + 1), []);
  const imageBase = useMemo(() => apiBaseOf(config), [config]);
  const value = useMemo<BrandingContext>(
    () => ({ branding, imageBase, refresh }),
    [branding, imageBase, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The shared public look; without a provider it is the defaults, so a component can be drawn alone. */
export function useBranding(): BrandingContext {
  return useContext(Context);
}
