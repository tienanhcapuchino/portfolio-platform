'use client';

import { useLayoutEffect, useSyncExternalStore } from 'react';
import { ProtoIcon } from '@/components/ui/ProtoIcon';
import { currentMode, toggleMode, type Mode } from '@/lib/theme-mode';

export interface ThemeToggleProps {
  readonly label: string;
  readonly toDark: string;
  readonly toLight: string;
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
  // was rendered again by the client, as every 404 is, or a script that was blocked), the saved mode is put back here,
  // before the browser paints: after the paint a dark page would first show light.
  useLayoutEffect(() => {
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

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-pressed={dark}
      aria-label={label}
      title={dark ? toLight : toDark}
      onClick={toggleMode}
      data-testid="theme-toggle"
      data-parity="theme-toggle"
    >
      <ProtoIcon name={dark ? 'sun' : 'moon'} />
    </button>
  );
}
