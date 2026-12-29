'use client';

import { ProtoIcon } from '@/components/ui/ProtoIcon';
import { preloadDialog } from '@/components/palette/load-dialog';
import { paletteStore } from '@/components/palette/palette-store';

/** The button of the header that opens the palette; the shortcut is written on it (the writing is hidden on a small screen). */
export function CommandPaletteButton({ label }: { readonly label: string }) {
  return (
    <button
      type="button"
      className="palette-button"
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => paletteStore.set(true)}
      onPointerEnter={preloadDialog}
      onFocus={preloadDialog}
      data-testid="palette-button"
      data-parity="palette-button"
    >
      <ProtoIcon name="cmd" />
      <kbd>Ctrl K</kbd>
    </button>
  );
}
