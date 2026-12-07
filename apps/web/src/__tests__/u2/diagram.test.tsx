import { render } from '@testing-library/react';
import { ProductionSystem } from '@/components/pages/HomeSections';

/** Width of the diagram on a 360px screen: 360 - 2 x 24 (page) - 2 x (24 + 1) (frame) = 262, but
 *  the spec measures with 278px (the frame without its border); the stricter 262 is checked too. */
const WIDTH_AT_360 = 278;

function diagram() {
  const { container } = render(<ProductionSystem locale="en" projects={[]} />);
  const svg = container.querySelector('svg')!;
  const [minX, minY, width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number);
  return { svg, minX: minX!, minY: minY!, width: width!, height: height! };
}

describe('diagram of the production block (FR1.3)', () => {
  it('is a 2x2 grid with its label kept', () => {
    const { svg } = diagram();

    expect(svg).toHaveAttribute('role', 'img');
    expect(svg).toHaveAttribute('aria-label', expect.stringMatching(/.+/));
    expect(svg.querySelectorAll('rect')).toHaveLength(4);
    const xs = new Set([...svg.querySelectorAll('rect')].map((rect) => rect.getAttribute('x')));
    const ys = new Set([...svg.querySelectorAll('rect')].map((rect) => rect.getAttribute('y')));
    expect([...xs]).toHaveLength(2);
    expect([...ys]).toHaveLength(2);
  });

  it('shows its text at 11px or more on a 360px screen', () => {
    const { svg, width } = diagram();

    for (const text of svg.querySelectorAll('text')) {
      const fontSize = Number(text.getAttribute('font-size'));
      expect(fontSize * (WIDTH_AT_360 / width), text.textContent ?? '').toBeGreaterThanOrEqual(11);
      expect(fontSize * (262 / width), text.textContent ?? '').toBeGreaterThanOrEqual(11);
    }
  });

  it('keeps every box inside the view box', () => {
    const { svg, minX, minY, width, height } = diagram();

    for (const rect of svg.querySelectorAll('rect')) {
      const x = Number(rect.getAttribute('x'));
      const y = Number(rect.getAttribute('y'));
      const w = Number(rect.getAttribute('width'));
      const h = Number(rect.getAttribute('height'));
      expect(x).toBeGreaterThanOrEqual(minX);
      expect(y).toBeGreaterThanOrEqual(minY);
      expect(x + w).toBeLessThanOrEqual(minX + width);
      expect(y + h).toBeLessThanOrEqual(minY + height);
    }
  });

  it('keeps the text of each box inside it', () => {
    const { svg } = diagram();
    const rects = [...svg.querySelectorAll('rect')];

    [...svg.querySelectorAll('text')].forEach((text, index) => {
      const rect = rects[index]!;
      const x = Number(text.getAttribute('x'));
      const y = Number(text.getAttribute('y'));
      expect(x).toBe(Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2);
      expect(y).toBeGreaterThan(Number(rect.getAttribute('y')));
      expect(y).toBeLessThan(Number(rect.getAttribute('y')) + Number(rect.getAttribute('height')));
    });
  });

  it('draws three arrows and loads nothing from outside', () => {
    const { svg } = diagram();

    expect(svg.querySelectorAll('path')).toHaveLength(3);
    expect(svg.outerHTML).not.toMatch(/https?:|url\(|<image|<use/);
  });
});
