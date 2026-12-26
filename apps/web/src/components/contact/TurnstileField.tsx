'use client';

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
  type Ref,
} from 'react';
import {
  dropTurnstileScript,
  loadTurnstile,
  type TurnstileApi,
} from '@/components/contact/turnstile-loader';

/** How long the script and the widget may take before the check counts as broken. */
export const TURNSTILE_LOAD_TIMEOUT_MS = 10_000;

export interface TurnstileHandle {
  /** Asks for a new token: a token works once. */
  reset(): void;
  /** Loads or draws the widget again, only when it is broken. */
  retryIfBroken(): void;
}

export interface TurnstileFieldProps {
  readonly siteKey: string;
  readonly language: string;
  readonly label: string;
  /** False until the visitor first enters a field, changes one or presses Send. */
  readonly load: boolean;
  /** `null` when there is no usable token. */
  readonly onToken: (token: string | null) => void;
  readonly onBroken: () => void;
  /** The check ran out of time before or after it gave a token. */
  readonly onExpired?: () => void;
  readonly ref?: Ref<TurnstileHandle>;
}

type Theme = 'light' | 'dark';

function currentTheme(): Theme {
  const classes = document.documentElement.classList;
  if (classes.contains('dark')) {
    return 'dark';
  }
  if (classes.contains('light')) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** The colour mode lives on the root element (`ThemeToggle`) and in the system setting. */
function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', onChange);
  return () => {
    observer.disconnect();
    media.removeEventListener('change', onChange);
  };
}

/**
 * The place of the Turnstile widget. It keeps 65px free whether the widget is there or not, so
 * nothing below it moves (NFR5.4). The token goes to `onToken` and nowhere else.
 */
export function TurnstileField({
  siteKey,
  language,
  label,
  load,
  onToken,
  onBroken,
  onExpired,
  ref,
}: TurnstileFieldProps) {
  const theme = useSyncExternalStore<Theme>(subscribeTheme, currentTheme, () => 'light');
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<{ api: TurnstileApi; id: string } | null>(null);
  const broken = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const events = useRef({ onToken, onBroken, onExpired });

  useEffect(() => {
    events.current = { onToken, onBroken, onExpired };
  });

  useEffect(() => {
    const host = container.current;
    if (!load || !host) {
      return;
    }
    let cancelled = false;
    broken.current = false;
    events.current.onToken(null);
    const fail = () => {
      if (!cancelled) {
        broken.current = true;
        events.current.onToken(null);
        events.current.onBroken();
      }
    };
    // Only until the widget is drawn: after that it may be waiting for the visitor.
    const timer = setTimeout(fail, TURNSTILE_LOAD_TIMEOUT_MS);
    const receive = (token: string) => {
      broken.current = false;
      events.current.onToken(token);
    };
    loadTurnstile().then(
      (api) => {
        if (cancelled) {
          return;
        }
        clearTimeout(timer);
        try {
          const id = api.render(host, {
            sitekey: siteKey,
            theme,
            language,
            appearance: 'interaction-only',
            callback: receive,
            'expired-callback': () => {
              events.current.onToken(null);
              events.current.onExpired?.();
              api.reset(id);
            },
            'error-callback': () => {
              fail();
              return true;
            },
            'timeout-callback': () => {
              events.current.onToken(null);
              events.current.onExpired?.();
            },
          });
          widget.current = { api, id };
        } catch {
          fail();
        }
      },
      () => {
        clearTimeout(timer);
        fail();
      },
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
      widget.current?.api.remove(widget.current.id);
      widget.current = null;
    };
  }, [load, siteKey, language, theme, attempt]);

  useImperativeHandle(
    ref,
    () => ({
      reset() {
        events.current.onToken(null);
        widget.current?.api.reset(widget.current.id);
      },
      retryIfBroken() {
        if (broken.current) {
          broken.current = false;
          if (!window.turnstile) {
            dropTurnstileScript();
          }
          setAttempt((count) => count + 1);
        }
      },
    }),
    [],
  );

  return (
    <div
      ref={container}
      className="contact-turnstile"
      role="group"
      aria-label={label}
      data-testid="contact-turnstile"
    />
  );
}
