// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Simulation, parseFlow } from '@portfolio/flow-sim';
import type { FlowScenario } from '@portfolio/api-client';

const pair = (en: string, vi = en) => ({ en, vi });
const evil = '<img src=x onerror=alert(1)>';

const scenario: FlowScenario = {
  version: 1,
  renderer: 'systems',
  scene: 'nvr',
  title: pair('T'),
  note: pair(evil),
  steps: [{ on: [], run: [], title: pair('One'), text: pair('Text'), log: [] }],
  hold: {
    cls: 'x',
    before: 0,
    count: false,
    label: pair(evil),
    title: pair('H'),
    text: pair('H'),
    off: [],
    bad: [],
    on: [],
    run: [],
    log: [],
    more: [],
    backTitle: pair('B'),
    backText: pair('B'),
    backLog: [],
  },
  beforeAfter: [],
  staticCaption: pair('C'),
};

describe('simulation', () => {
  it('reads a scenario of version 1 and refuses another', () => {
    expect(parseFlow(scenario, 'en')?.renderer).toBe('systems');
    expect(parseFlow({ ...scenario, version: 2 }, 'en')).toBeNull();
    expect(parseFlow({ ...scenario, renderer: 'hologram' }, 'en')).toBeNull();
  });

  it('never lets the words of a scenario become markup', () => {
    const flow = parseFlow(scenario, 'en');
    expect(flow).not.toBeNull();
    const html = renderToStaticMarkup(<Simulation slug="x" flow={flow!} locale="en" />);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x');
  });

  it('keeps the list of the log a list, inside the log region', () => {
    const cabinet = { ...scenario, renderer: 'cabinet-stepper', scene: null, hold: null };
    for (const one of [scenario, cabinet]) {
      const { container, unmount } = render(
        <Simulation slug="x" flow={parseFlow(one, 'en')!} locale="en" />,
      );
      const list = container.querySelector('#log')!;
      expect(list.tagName).toBe('OL');
      expect(list).not.toHaveAttribute('role');
      expect(list.parentElement).toHaveAttribute('role', 'log');
      expect(list.parentElement).toHaveAttribute('aria-live', 'polite');
      unmount();
    }
  });

  it('starts in the browser once its script has loaded, and answers the button', async () => {
    const step = scenario.steps![0]!;
    const flow = parseFlow(
      {
        ...scenario,
        renderer: 'cabinet-stepper',
        scene: null,
        hold: null,
        steps: [step, { ...step, title: pair('Two') }],
      },
      'en',
    );
    expect(flow).not.toBeNull();
    const { container } = render(<Simulation slug="x" flow={flow!} locale="en" />);
    const steps = () => [...container.querySelectorAll('#loan-steps li')];

    // Nothing is marked in the markup of the server: the script marks the step it is at.
    await waitFor(() => expect(steps()[0]).toHaveClass('on'));
    fireEvent.click(container.querySelector('#loan-next')!);
    expect(steps()[1]).toHaveClass('on');
    expect(steps()[0]).toHaveClass('done');
  });

  it('plays all the steps on the page of the site, whose header has a name of its own', async () => {
    // jsdom draws nothing: every element has a box, or the code that keeps the picture on screen returns at once.
    const rects = vi
      .spyOn(Element.prototype, 'getClientRects')
      .mockReturnValue([new DOMRect()] as unknown as DOMRectList);
    const flow = parseFlow(
      { ...scenario, hold: null, steps: [...scenario.steps!, ...scenario.steps!] },
      'en',
    )!;
    const { container, unmount } = render(
      <>
        <header className="site-header" />
        <nav className="tab-bar" />
        <Simulation slug="x" flow={flow} locale="en" />
      </>,
    );
    await waitFor(() => expect(container.querySelector('#flow-n')).not.toBeEmptyDOMElement());
    fireEvent.click(container.querySelector('#flow-play')!);
    expect(container.querySelector('#flow-play')).toHaveTextContent('Pause');
    unmount();
    rects.mockRestore();
  });

  it('stops its timers as soon as the page is left', async () => {
    const step = { ...scenario.steps![0]!, log: [{ source: 'a', message: 'm', ms: 1 }] };
    const flow = parseFlow({ ...scenario, steps: [step, step, step] }, 'en');
    expect(flow).not.toBeNull();
    const started = vi.spyOn(globalThis, 'setInterval');
    const cleared = vi.spyOn(globalThis, 'clearInterval');
    const { container, unmount } = render(<Simulation slug="x" flow={flow!} locale="en" />);
    await waitFor(() => expect(container.querySelector('#flow-n')).not.toBeEmptyDOMElement());
    started.mockClear();
    fireEvent.click(container.querySelector('#flow-play')!);
    // The button now reads "Pause": the play timer runs.
    expect(container.querySelector('#flow-play')).toHaveTextContent('Pause');
    const timer = started.mock.results.at(-1)!.value;
    cleared.mockClear();

    unmount();

    expect(cleared).toHaveBeenCalledWith(timer);
    vi.restoreAllMocks();
  });
});
