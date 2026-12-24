'use client';

import dynamic from 'next/dynamic';
import { useEffect, useSyncExternalStore } from 'react';
import { paletteStore } from '@/components/palette/palette-store';
import type { PaletteMessages, PaletteProject } from '@/components/palette/CommandPaletteDialog';
import type { Locale } from '@/lib/config';

// The dialog is loaded the first time the palette is asked for, so it costs a page that never opens it nothing.
const Dialog = dynamic(() => import('@/components/palette/CommandPaletteDialog'), { ssr: false });

export interface CommandPaletteHostProps {
  readonly locale: Locale;
  readonly messages: PaletteMessages;
  readonly projects: readonly PaletteProject[];
  readonly pages: readonly { readonly label: string; readonly href: string }[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly email: string | null;
  readonly cvLang: Locale | null;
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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return requested ? <Dialog {...props} /> : null;
}
