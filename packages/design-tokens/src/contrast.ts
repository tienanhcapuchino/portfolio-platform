import type { ColorName } from './tokens.ts';

/** WCAG 2.x relative luminance of a "#rrggbb" colour. */
export function relativeLuminance(hex: string): number {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) {
    throw new Error(`Not a #rrggbb colour: ${hex}`);
  }
  const [red, green, blue] = match.slice(1).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(first: string, second: string): number {
  const [high, low] = [relativeLuminance(first), relativeLuminance(second)].sort(
    (a, b) => b - a,
  ) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

/** `text` needs 4.5:1; `ui` (large text, interface parts, focus ring) needs 3:1. */
export type ContrastUse = 'text' | 'ui';

export const requiredRatio: Record<ContrastUse, number> = { text: 4.5, ui: 3 };

export interface ColorPair {
  readonly foreground: ColorName;
  readonly background: ColorName;
  readonly use: ContrastUse;
}

const textOn = (foreground: ColorName, ...backgrounds: ColorName[]): ColorPair[] =>
  backgrounds.map((background) => ({ foreground, background, use: 'text' }));

const uiOn = (foreground: ColorName, ...backgrounds: ColorName[]): ColorPair[] =>
  backgrounds.map((background) => ({ foreground, background, use: 'ui' }));

/**
 * Every colour combination the applications may use. `border` is a purely decorative separator
 * and carries no information, so it has no pair; controls use `input`. `primary` is a fill that is
 * never text on a light surface and always carries `primaryForeground`, so it is not measured
 * against the page (a yellow or orange fill cannot reach 3 to 1 there; the label does the work).
 */
export const colorPairs: readonly ColorPair[] = [
  ...textOn('foreground', 'background', 'card', 'muted'),
  ...textOn('cardForeground', 'card', 'background'),
  ...textOn('mutedForeground', 'background', 'card', 'muted'),
  ...textOn('primaryForeground', 'primary'),
  ...textOn('primaryHoverForeground', 'primaryHover'),
  ...textOn('secondaryForeground', 'secondary'),
  ...textOn('accent', 'background', 'card', 'muted', 'accentSoft'),
  ...textOn('foreground', 'accentSoft'),
  ...textOn('accentForeground', 'accent'),
  ...textOn('onBoard', 'board'),
  ...textOn('success', 'background', 'card', 'muted'),
  ...textOn('danger', 'background', 'card', 'muted'),
  ...uiOn('input', 'background', 'card'),
  ...uiOn('focusRing', 'background', 'card', 'muted'),
];
