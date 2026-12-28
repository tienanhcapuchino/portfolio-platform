'use client';

import dynamic from 'next/dynamic';
import { useEffect, useSyncExternalStore } from 'react';
import { loadDialog, preloadDialog } from '@/components/palette/load-dialog';
import { early, paletteStore } from '@/components/palette/palette-store';
import type { PaletteMessages, PaletteProject } from '@/components/palette/CommandPaletteDialog';
import type { Locale } from '@/lib/config';

// The dialog is not part of the first load of a page: it comes when the page has nothing else to do, or when it is asked for.
const Dialog = dynamic(loadDialog, { ssr: false });

export interface CommandPaletteHostProps {
  readonly locale: Locale;
  readonly messages: PaletteMessages;
  readonly projects: readonly PaletteProject[];
  readonly pages: readonly { readonly label: string; readonly href: string }[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly email: string | null;
  readonly cvLang: Locale | null;
}

/** Keeps what is typed while the dialog is on its way, and lets Esc call the opening off. */
function keepEarlyKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    paletteStore.set(false);
  } else if (event.key === 'Backspace') {
    early.typed = early.typed.slice(0, -1);
  } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    early.typed += event.key;
  } else {
    return;
  }
  event.preventDefault();
}

/** Listens for Ctrl or Cmd with K on the whole page and mounts the dialog when the palette is first opened. */
export function CommandPaletteHost(props: CommandPaletteHostProps) {
  const requested = useSyncExternalStore(
    paletteStore.subscribe,
    paletteStore.wasOpened,
    () => false,
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        paletteStore.toggle();
      } else if (paletteStore.isOpen() && !early.ready) {
        keepEarlyKey(event);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    // Not every browser has `requestIdleCallback`; asking twice costs nothing, so nothing is called off.
    (window.requestIdleCallback ?? window.setTimeout)(preloadDialog);
  }, []);
  return requested ? <Dialog {...props} /> : null;
}
