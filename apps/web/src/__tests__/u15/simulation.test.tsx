// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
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
});
