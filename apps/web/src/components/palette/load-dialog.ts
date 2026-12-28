/** The code of the dialog, asked for by the host and ahead of time by whoever expects the palette to be opened. */
export const loadDialog = () => import('@/components/palette/CommandPaletteDialog');

export function preloadDialog(): void {
  // A failed download is not an error here: opening the palette asks again.
  void loadDialog().catch(() => {});
}
