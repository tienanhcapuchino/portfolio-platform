// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Simulation, type ProtoFlow } from '@portfolio/flow-sim';

const seed = JSON.parse(
  readFileSync(path.resolve('../../docs/public-site-redesign/v2/mock/seed-v7.json'), 'utf8'),
) as { projects: { slug: string; flowScenario: ProtoFlow }[] };

/** The text of every `<text>` drawn in two lines, as a reader of the page's text gets it (lot 19). */
function twoLineTexts(slug: string, locale: 'en' | 'vi'): string[] {
  const flow = seed.projects.find((project) => project.slug === slug)!.flowScenario;
  const html = document.createElement('div');
  html.innerHTML = renderToStaticMarkup(<Simulation slug={slug} flow={flow} locale={locale} />);
  return [...html.querySelectorAll('text')]
    .filter((text) => text.querySelectorAll('tspan[x]').length === 2)
    .map((text) => text.textContent ?? '');
}

describe('the words of a diagram drawn on two lines', () => {
  it('keeps a space between the lines in the camera diagram', () => {
    const texts = twoLineTexts('nvr-camera-alert-platform', 'vi');

    expect(texts).toContain('một định dạng');
    expect(texts).toContain('đẩy trực tiếp');
  });

  it('keeps a space between the lines of the cabinet screen', () => {
    expect(twoLineTexts('smart-cabinet', 'en')).toContain('DOOR 03 OPEN');
  });
});
