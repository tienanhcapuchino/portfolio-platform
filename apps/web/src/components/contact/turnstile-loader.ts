/** Loading of Cloudflare Turnstile: one script tag, only when the form asks for it (NFR5.3). */
export const TURNSTILE_SCRIPT_URL =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export interface TurnstileOptions {
  readonly sitekey: string;
  readonly theme: 'light' | 'dark';
  readonly language: string;
  readonly appearance?: 'always' | 'execute' | 'interaction-only';
  readonly callback: (token: string) => void;
  readonly 'expired-callback': () => void;
  readonly 'error-callback': () => boolean;
  readonly 'timeout-callback': () => void;
}

/** The part of `window.turnstile` the web uses. */
export interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let pending: { script: HTMLScriptElement; promise: Promise<TurnstileApi> } | null = null;

/** Removes a script tag that has not run, so that the next load inserts a new one. */
export function dropTurnstileScript(): void {
  pending?.script.remove();
  pending = null;
}

export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }
  if (pending) {
    return pending.promise;
  }
  const script = document.createElement('script');
  script.src = TURNSTILE_SCRIPT_URL;
  script.async = true;
  const promise = new Promise<TurnstileApi>((resolve, reject) => {
    const fail = () => {
      if (pending?.script === script) {
        dropTurnstileScript();
      }
      reject(new Error('The verification script did not load'));
    };
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    script.onerror = fail;
  });
  pending = { script, promise };
  document.head.appendChild(script);
  return promise;
}
