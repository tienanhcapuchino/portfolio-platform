// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Simulation, type ProtoFlow } from '@portfolio/flow-sim';
import { FIRST_OUT, toolWallSvg } from '@/components/home/wall';
import { HeroStage } from '@/components/home/HeroStage';

const seed = JSON.parse(
  readFileSync(path.resolve('../../docs/public-site-redesign/v2/mock/seed-v7.json'), 'utf8'),
) as { projects: { slug: string; flowScenario: ProtoFlow }[] };

/** The markup without what only time brings (the log, the packets on their way) and without the order of classes. */
function picture(root: Element): string {
  const copy = root.cloneNode(true) as Element;
  copy.querySelectorAll('#log li, .g-pks > *').forEach((e) => e.remove());
  copy.querySelectorAll('[class]').forEach((e) => {
    e.setAttribute('class', [...new Set(e.classList)].sort().join(' '));
    if (e.getAttribute('class') === '') e.removeAttribute('class');
  });
  copy.querySelectorAll<HTMLElement>('[style]').forEach((e) => {
    e.setAttribute('style', (e.getAttribute('style') ?? '').replace(/[\s;]/g, ''));
  });
  return copy.innerHTML;
}

describe('what the visual review against the prototype found', () => {
  it('keeps every dark rule of the prototype, for the button and for the system', () => {
    const css = readFileSync(path.resolve('src/app/site-v7.css'), 'utf8');
    // `.night` is the dark mode of the prototype; the site never sets it, so a rule that keeps it never applies.
    expect(css).not.toContain('.night');
    for (const rule of ["html[data-theme='workshop']DARK .lk", 'html[data-theme]DARK .lk-log']) {
      expect(css).toContain(`${rule.replace('DARK', '.dark')} {`);
      expect(css).toContain(`${rule.replace('DARK', ':not(.light)')} {`);
    }
  });

  it('gives the tick box its margin and the links of the footer their height back', () => {
    const shared = readFileSync(path.resolve('src/app/shared.css'), 'utf8');
    const frame = readFileSync(path.resolve('src/app/frame.css'), 'utf8');
    expect(shared).toMatch(/\.sw input\[type='checkbox'\] \{\s*margin: 3px 3px 3px 4px;/);
    expect(frame).toMatch(/\.site-footer a \{[^}]*min-height: 2rem;/);
  });

  it.each(['en', 'vi'] as const)('writes the line under the board on the server (%s)', (locale) => {
    const html = document.createElement('div');
    html.innerHTML = renderToStaticMarkup(
      <HeroStage locale={locale} intro={null} wall={toolWallSvg(locale, FIRST_OUT)} />,
    );
    const first = html.querySelector('#w-cap')!.textContent;
    expect(first).toContain(locale === 'en' ? '29 of 30' : '29/30');
    // The script then writes the same line, so nothing moves.
    window.matchMedia ??= (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    const { container } = render(
      <HeroStage locale={locale} intro={null} wall={toolWallSvg(locale, FIRST_OUT)} />,
    );
    expect(container.querySelector('#w-cap')).toHaveTextContent(first!);
  });

  it.each(
    seed.projects.flatMap((p) => (['en', 'vi'] as const).map((l) => [p.slug, l, p] as const)),
  )(
    'draws the first step of the simulation on the server as the script does (%s, %s)',
    async (slug, locale, project) => {
      const element = <Simulation slug={slug} flow={project.flowScenario} locale={locale} />;
      const server = document.createElement('div');
      server.innerHTML = renderToStaticMarkup(element);
      expect(server.querySelector('#flow-h, #loan-h')).not.toBeEmptyDOMElement();

      const { container, unmount } = render(element);
      // The first line of the log is what only the script writes.
      await waitFor(() => expect(container.querySelector('#log li')).not.toBeNull());
      expect(picture(server)).toBe(picture(container));
      unmount();
    },
  );
});
