import type { Page } from '@playwright/test';

/** The spacing a visitor may set (WCAG 1.4.12). */
export const SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
p { margin-bottom: 2em !important; }`;

/** The days kept in the database, as the camera figure shows them: how many, and the narrowest side of one, in CSS pixels. */
export const dayMarks = (page: Page, figure: string) =>
  page.locator(figure).evaluate((root) => {
    const days = Array.from(root.querySelectorAll('.nv-days i'), (i) => i.getBoundingClientRect());
    return {
      count: days.length,
      thinnest: Math.min(...days.map((day) => Math.min(day.width, day.height))),
    };
  });

/** Contrast of the squares of the pages with the card they stand on (WCAG 1.4.11). */
export const squareContrast = (page: Page, figure: string) =>
  page.locator(figure).evaluate((root) => {
    const canvas = document.createElement('canvas').getContext('2d')!;
    // Any form of colour (rgb, color(srgb …)) comes out of the canvas as the pixel the screen gets.
    const light = (colour: string) => {
      canvas.fillStyle = colour;
      canvas.fillRect(0, 0, 1, 1);
      const [r, g, b] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (value) => {
        const c = value / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const grid = root.querySelector('.nv-grid')!;
    const [low, high] = [
      light(getComputedStyle(grid).color),
      light(getComputedStyle(grid.closest('.nv-card')!).backgroundColor),
    ].sort((a, b) => a - b);
    return (high! + 0.05) / (low! + 0.05);
  });

/** The words of the camera figure that stand alone on a line of a text of two words or more. */
export const loneLines = (page: Page, figure: string) =>
  page.locator(figure).evaluate((root) =>
    Array.from(root.querySelectorAll('.nv-k, .nv-v, .nv-p, .nv-cap, .nv-note')).flatMap((p) => {
      const range = document.createRange();
      const node = p.firstChild!;
      const lines = new Map<number, string[]>();
      // A no-break space keeps two words together.
      for (const word of node.textContent!.matchAll(/[^ ]+/g)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const top = Math.round(range.getBoundingClientRect().top);
        lines.set(top, [...(lines.get(top) ?? []), word[0]]);
      }
      const words = Array.from(lines.values()).flat().length;
      return words < 2
        ? []
        : Array.from(lines.values())
            .filter((line) => line.length === 1 && !line[0]!.includes('\u00a0'))
            .map((line) => `${line[0]} in "${p.textContent}"`);
    }),
  );

/**
 * The line of the copyright in Vietnamese: the compound words of the sentence that a line break parts, and the words that
 * stand alone on a line.
 */
export const copyrightBreaks = (page: Page) =>
  page.getByTestId('footer-copyright').evaluate((line) => {
    const range = document.createRange();
    const words = Array.from(line.childNodes).flatMap((node) =>
      // A no-break space parts two words here as a space does.
      Array.from(node.textContent!.matchAll(/\S+/g), (word) => {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        return { text: word[0], top: Math.round(range.getBoundingClientRect().top) };
      }),
    );
    const split = ['xây dựng', 'triển khai', 'vận hành'].filter((compound) => {
      const [first, second] = compound.split(' ');
      const at = words.findIndex(
        (word, i) => word.text.startsWith(first!) && words[i + 1]?.text.startsWith(second!),
      );
      return at < 0 || words[at]!.top !== words[at + 1]!.top;
    });
    const lone = words
      .filter((word) => words.filter((other) => other.top === word.top).length < 2)
      .map((word) => word.text);
    return { split, lone };
  });
