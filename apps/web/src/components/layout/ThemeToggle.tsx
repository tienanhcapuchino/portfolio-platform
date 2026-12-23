'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { ProtoIcon } from '@/components/ui/ProtoIcon';

export interface ThemeToggleProps {
  readonly label: string;
  readonly toDark: string;
  readonly toLight: string;
}

type Mode = 'light' | 'dark';

function currentMode(): Mode {
  const root = document.documentElement;
  if (root.classList.contains('dark')) {
    return 'dark';
  }
  if (root.classList.contains('light')) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function subscribe(onChange: () => void): () => void {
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
 * Switches between light and dark and remembers the choice (PS8). Before the first choice the page
 * follows the system; the stored value is read by the script in the head, before the first paint.
 * The state lives on the root element, which the button only reads and changes.
 */
export function ThemeToggle({ label, toDark, toLight }: ThemeToggleProps) {
  // On the server, and while the page is hydrating, the mode is unknown and shown as light.
  const mode = useSyncExternalStore<Mode>(subscribe, currentMode, () => 'light');
  const dark = mode === 'dark';

  // The script of the head puts the saved mode on the page before it is painted. When that did not happen (a page that
  // was rendered again by the client, or a script that was blocked), the saved mode is put back here.
  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('light') || root.classList.contains('dark')) {
      return;
    }
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'light' || saved === 'dark') {
        root.classList.add(saved);
      }
    } catch {
      // Storage can be blocked: the page then follows the system.
    }
  }, []);

  const toggle = () => {
    const next: Mode = dark ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(next);
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be blocked; the choice then lasts until the page is left.
    }
  };

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label={label}
      title={dark ? toLight : toDark}
      onClick={toggle}
      data-testid="theme-toggle"
      data-parity="theme-toggle"
    >
      <ProtoIcon name="moon" />
    </button>
  );
}
