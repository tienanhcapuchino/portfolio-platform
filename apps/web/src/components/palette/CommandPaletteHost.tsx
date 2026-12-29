'use client';

import { useEffect, useState, useSyncExternalStore, type ComponentType } from 'react';
import { loadDialog, preloadDialog } from '@/components/palette/load-dialog';
import { early, paletteStore } from '@/components/palette/palette-store';
import type {
  CommandPaletteDialogProps,
  PaletteMessages,
  PaletteProject,
} from '@/components/palette/CommandPaletteDialog';
import type { Locale } from '@/lib/config';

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
  // The dialog is not part of the first load of a page: it comes when the page has nothing else to do, or when it is
  // asked for. Loaded by hand: a download that fails closes the palette, and the next opening asks again.
  const open = useSyncExternalStore(paletteStore.subscribe, paletteStore.isOpen, () => false);
  const [Dialog, setDialog] = useState<ComponentType<CommandPaletteDialogProps> | null>(null);
  useEffect(() => {
    if (open && !Dialog) {
      loadDialog().then(
        (loaded) => setDialog(() => loaded.default),
        () => paletteStore.set(false),
      );
    }
  }, [open, Dialog]);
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
  return requested && Dialog ? <Dialog {...props} /> : null;
}
