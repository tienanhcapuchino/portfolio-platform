import { act } from '@testing-library/react';

type Options = {
  sitekey: string;
  theme: 'light' | 'dark';
  language: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => boolean;
  'timeout-callback': () => void;
};

/** A stand-in for `window.turnstile`: it keeps the widgets drawn and lets a test play what Cloudflare would do. */
export interface FakeTurnstile {
  rendered: { id: string; options: Options; removed: boolean }[];
  resets: string[];
  /** The widget that is on the page now. */
  current: () => { id: string; options: Options };
  /** Cloudflare solved the challenge. */
  solve: (token?: string) => void;
  expire: () => void;
  fail: () => void;
  timeout: () => void;
  uninstall: () => void;
}

/** The marker is a made up token, so a test can look for it in the console. */
export const TOKEN_MARKER = 'token-marker-4417';

export function installFakeTurnstile(): FakeTurnstile {
  const rendered: FakeTurnstile['rendered'] = [];
  const resets: string[] = [];
  window.turnstile = {
    render: (_container, options) => {
      const id = `widget-${rendered.length + 1}`;
      rendered.push({ id, options: options as unknown as Options, removed: false });
      return id;
    },
    reset: (id) => {
      resets.push(id);
    },
    remove: (id) => {
      const widget = rendered.find((item) => item.id === id);
      if (widget) {
        widget.removed = true;
      }
    },
  };
  const current = () => {
    const live = rendered.filter((item) => !item.removed);
    const widget = live[live.length - 1];
    if (!widget) {
      throw new Error('No widget is on the page.');
    }
    return widget;
  };
  return {
    rendered,
    resets,
    current,
    solve: (token = TOKEN_MARKER) => act(() => current().options.callback(token)),
    expire: () => act(() => current().options['expired-callback']()),
    fail: () => act(() => void current().options['error-callback']()),
    timeout: () => act(() => current().options['timeout-callback']()),
    uninstall: () => {
      delete window.turnstile;
    },
  };
}
