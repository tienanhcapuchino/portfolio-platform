// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Simulation, type ProtoFlow } from '@portfolio/flow-sim';

const seed = JSON.parse(
  readFileSync(path.resolve('../../docs/public-site-redesign/v2/mock/seed-v7.json'), 'utf8'),
) as { projects: { slug: string; flowScenario: ProtoFlow }[] };
const of = (slug: string) => seed.projects.find((p) => p.slug === slug)!;

const passes = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia;
});
afterEach(() => vi.useRealTimers());

async function open(slug: string, locale: 'en' | 'vi' = 'en') {
  const view = render(<Simulation slug={slug} flow={of(slug).flowScenario} locale={locale} />);
  await passes(1000);
  const one = <T extends Element = HTMLElement>(selector: string) =>
    view.container.querySelector<T>(selector)!;
  const all = (selector: string) => [...view.container.querySelectorAll<HTMLElement>(selector)];
  return { ...view, one, all };
}

describe('the cabinet (V17.1, V17.2)', () => {
  async function cabinet() {
    const view = await open('smart-cabinet');
    const step = () => view.one('#loan-cab').dataset.st;
    const current = () =>
      view
        .all('#loan-steps button')
        .findIndex((button) => button.getAttribute('aria-current') === 'step');
    // The lines of the log by the step that wrote them.
    const logged = () => view.all('#log li').map((line) => line.dataset.step);
    const press = async (selector: string) => {
      fireEvent.click(view.one(selector));
      await passes(2000);
    };
    return { ...view, step, current, logged, press };
  }

  it('jumps to a pressed step, with the lines of the steps in between in the log', async () => {
    const view = await cabinet();
    expect(view.all('#loan-steps button')).toHaveLength(5);
    expect(view.current()).toBe(0);
    expect(view.one<HTMLButtonElement>('#loan-prev')).toBeDisabled();

    fireEvent.click(view.all('#loan-steps button')[3]!);
    await passes(2000);

    expect(view.step()).toBe('3');
    expect(view.current()).toBe(3);
    expect(view.one('#loan-h')).toHaveTextContent(of('smart-cabinet').flowScenario.steps[3]!.en[0]);
    expect(view.logged()).toEqual(['0', '1', '2', '2', '3']);
  });

  it('goes back and takes the later lines out of the log', async () => {
    const view = await cabinet();
    fireEvent.click(view.all('#loan-steps button')[3]!);
    await passes(2000);

    await view.press('#loan-prev');
    expect(view.step()).toBe('2');
    expect(view.logged()).toEqual(['0', '1', '2', '2']);

    fireEvent.click(view.all('#loan-steps button')[0]!);
    await passes(2000);
    expect(view.logged()).toEqual(['0']);
    expect(view.one<HTMLButtonElement>('#loan-prev')).toBeDisabled();
  });

  it('plays to the last step and stops there, or stops when asked to', async () => {
    const view = await cabinet();
    const play = () => view.one('#loan-play');

    fireEvent.click(play());
    expect(play()).toHaveTextContent('Pause');
    await passes(1700);
    expect(view.step()).toBe('1');
    fireEvent.click(play());
    await passes(5000);
    expect(view.step()).toBe('1');
    expect(play()).toHaveTextContent('Play it all');

    fireEvent.click(play());
    await passes(10_000);
    expect(view.step()).toBe('4');
    expect(play()).toHaveTextContent('Play it all');

    await view.press('#loan-next');
    expect(view.step()).toBe('0');
    expect(view.logged()).toEqual(['0']);
  });

  it('keeps no note about the drawing (V17.4)', async () => {
    const view = await cabinet();
    expect(view.container).not.toHaveTextContent('A simplified drawing');
  });
});

describe('the message log of every simulation (V17.3)', () => {
  it.each(seed.projects.map((p) => [p.slug, p] as const))(
    'is shut behind its summary, and in the markup of the server (%s)',
    (slug, project) => {
      for (const [locale, words] of [
        ['en', 'Show the technical log'],
        ['vi', 'Xem log kỹ thuật'],
      ] as const) {
        const html = document.createElement('div');
        html.innerHTML = renderToStaticMarkup(
          <Simulation slug={slug} flow={project.flowScenario} locale={locale} />,
        );
        const box = html.querySelector('details.loan-log')!;
        expect(box.hasAttribute('open')).toBe(false);
        expect(box.querySelector('summary')!.textContent).toBe(words);
        expect(box.querySelector('[role="log"] #log')).not.toBeNull();
      }
    },
  );

  it('leaves a reader who scrolled up where they are', async () => {
    const view = await open('smart-cabinet');
    const list = view.one<HTMLOListElement>('#log');
    Object.defineProperties(list, {
      scrollHeight: { configurable: true, get: () => 500 },
      clientHeight: { configurable: true, get: () => 100 },
    });

    list.scrollTop = 20;
    fireEvent.click(view.one('#loan-next'));
    await passes(2000);
    expect(list.scrollTop).toBe(20);

    list.scrollTop = 400;
    fireEvent.click(view.one('#loan-next'));
    await passes(2000);
    expect(list.scrollTop).toBe(500);
  });
});

describe('the two tanks of NHG (V18)', () => {
  it('moves the orange block from left to right only, and joins the tanks from step 5', async () => {
    const view = await open('nhg-learning-management-cluster');
    const x = (element: HTMLElement) =>
      Number(/translate\((\d+)px/.exec(element.style.transform)![1]);
    const tokens = () => view.all('.sg-tok').map(x);
    const joined = () => view.all('.sg-match').map((g) => g.classList.contains('vis'));
    let before = tokens();
    expect(before).toHaveLength(2);
    for (let step = 1; step < 6; step++) {
      fireEvent.click(view.one('#flow-next'));
      await passes(2000);
      const now = tokens();
      now.forEach((at, i) => expect(at).toBeGreaterThanOrEqual(before[i]!));
      before = now;
      expect(joined()).toEqual([step >= 4, step >= 4]);
    }
    expect(view.container).not.toHaveTextContent('Check');
    expect(view.container).toHaveTextContent('1,000 of 1,000 records match');
  });
});
