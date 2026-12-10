import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';
import type { Lang } from '@/i18n/messages';
import { useTheme } from '@/theme/ThemeProvider';

/** The explicit render script of Cloudflare; the CSP allows exactly this host (NFR1.34). */
export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface RenderOptions {
  sitekey: string;
  theme: 'light' | 'dark';
  language: Lang;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => boolean;
  'timeout-callback': () => void;
}

/** The part of `window.turnstile` this application uses. */
interface TurnstileApi {
  render: (container: HTMLElement, options: RenderOptions) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** One script load for the page. A failure clears it, so the next call tries again (BR32.4). */
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (!scriptPromise) {
    scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TURNSTILE_SCRIPT_URL;
      script.async = true;
      script.onload = () =>
        window.turnstile ? resolve(window.turnstile) : reject(new Error('no widget'));
      script.onerror = () => {
        script.remove();
        reject(new Error('script'));
      };
      document.head.appendChild(script);
    }).catch((error: unknown) => {
      scriptPromise = null;
      throw error;
    });
  }
  return scriptPromise;
}

/** For tests: forget a load that is still pending, as a page reload would. */
export function resetTurnstileLoader(): void {
  scriptPromise = null;
}

/**
 * The Cloudflare Turnstile widget of L1 (BR32.3, BR32.4). It loads `api.js` once, draws the widget again when
 * the theme or the language changes, and removes it when it leaves the page. The token goes to `onToken` and
 * nowhere else: it is not kept in a state, a store, the console or a URL (NFR1.37). `onToken(null)` means the
 * token is no longer usable (expired, an error, or a reset). Changing `resetKey` asks for a new token, which the
 * login does after every answer that is not a success, because a token works once.
 */
export function TurnstileWidget({
  siteKey,
  resetKey,
  onToken,
}: {
  siteKey: string;
  resetKey: number;
  onToken: (token: string | null) => void;
}) {
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const api = useRef<TurnstileApi | null>(null);
  const tokenSink = useRef(onToken);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    tokenSink.current = onToken;
  });

  useEffect(() => {
    let cancelled = false;
    const host = container.current;
    tokenSink.current(null);
    loadTurnstile().then(
      (turnstile) => {
        if (cancelled || !host) {
          return;
        }
        api.current = turnstile;
        setLoadFailed(false);
        widgetId.current = turnstile.render(host, {
          sitekey: siteKey,
          theme,
          language: lang,
          callback: (token) => tokenSink.current(token),
          'expired-callback': () => tokenSink.current(null),
          'error-callback': () => {
            tokenSink.current(null);
            return true;
          },
          'timeout-callback': () => tokenSink.current(null),
        });
      },
      () => {
        if (!cancelled) {
          setLoadFailed(true);
        }
      },
    );
    return () => {
      cancelled = true;
      if (widgetId.current !== null) {
        api.current?.remove(widgetId.current);
      }
      widgetId.current = null;
    };
  }, [siteKey, theme, lang, attempt]);

  // The first value is the initial render, which already has a fresh widget: only a later change resets it.
  const firstReset = useRef(resetKey);
  useEffect(() => {
    if (firstReset.current === resetKey) {
      return;
    }
    firstReset.current = resetKey;
    tokenSink.current(null);
    if (widgetId.current !== null) {
      api.current?.reset(widgetId.current);
    }
  }, [resetKey]);

  return (
    <div className="flex flex-col gap-2" data-testid="turnstile">
      <div
        ref={container}
        role="group"
        aria-label={t('turnstile.label')}
        data-testid="turnstile-container"
      />
      {loadFailed && (
        <div className="flex flex-col gap-2" data-testid="turnstile-load-failed">
          <p role="alert" className="text-sm text-danger">
            {t('turnstile.loadFailed')}
          </p>
          <Button
            variant="ghost"
            className="self-start"
            data-testid="turnstile-reload"
            onClick={() => {
              setLoadFailed(false);
              setAttempt((count) => count + 1);
            }}
          >
            {t('turnstile.reload')}
          </Button>
        </div>
      )}
    </div>
  );
}
