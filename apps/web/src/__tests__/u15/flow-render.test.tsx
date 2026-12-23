import {
  FlowPlayer,
  FlowStatic,
  FlowStill,
  BeforeAfter,
  RENDERER_IDS,
  POSITIONS,
  actorsOf,
  beforeAfterOf,
  parseFlow,
} from '@portfolio/flow-sim';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { scenarioFor } from './flow-fixtures';

afterEach(() => vi.useRealTimers());

const model = (renderer: (typeof RENDERER_IDS)[number], locale: 'en' | 'vi' = 'en') =>
  parseFlow(scenarioFor(renderer), locale)!;

describe('every renderer (U15, AC9)', () => {
  it.each(RENDERER_IDS)('%s knows a place for each of its actors', (renderer) => {
    for (const actor of actorsOf(renderer)) {
      expect(POSITIONS[renderer][actor], actor).toBeDefined();
    }
  });

  it.each(RENDERER_IDS)(
    '%s draws every step, moves the token and ends on "run it again"',
    (renderer) => {
      const flow = model(renderer);
      const { container } = render(<FlowPlayer model={flow} locale="en" />);

      const stage = screen.getByTestId('flow-stage');
      expect(stage).toHaveAttribute('role', 'img');
      expect(stage).toHaveAttribute('aria-label', `Diagram: Flow of ${renderer}`);
      expect(container.querySelectorAll('[data-actor]').length).toBeGreaterThan(2);

      const seen = new Set<string>();
      for (let index = 0; index < flow.steps.length; index += 1) {
        expect(screen.getByTestId('flow-caption')).toHaveTextContent(
          `Step ${index + 1} / ${flow.steps.length}`,
        );
        expect(screen.getByTestId('flow-caption')).toHaveTextContent(flow.steps[index]!.title);
        seen.add(screen.getByTestId('flow-token').getAttribute('style')!);
        expect(
          container.querySelector(`[data-actor="${flow.steps[index]!.actor}"].on, .sg-door`),
        ).not.toBeNull();
        if (index < flow.steps.length - 1) {
          fireEvent.click(screen.getByTestId('flow-next'));
        }
      }
      expect(seen.size).toBeGreaterThan(1);
      expect(screen.getByTestId('flow-next')).toHaveTextContent('Run it again');

      fireEvent.click(screen.getByTestId('flow-next'));
      expect(screen.getByTestId('flow-caption')).toHaveTextContent(`Step 1 / ${flow.steps.length}`);
      expect(screen.getByTestId('flow-next')).toHaveTextContent('Next step');
    },
  );

  it.each(RENDERER_IDS)('%s has a fault switch only when its scenario has one', (renderer) => {
    render(<FlowPlayer model={model(renderer)} locale="en" />);

    const has = model(renderer).toggles.length;
    expect(screen.queryAllByRole('checkbox')).toHaveLength(has);
  });

  it.each(RENDERER_IDS)('%s as a still picture has no token and a name', (renderer) => {
    const { container } = render(<FlowStill model={model(renderer)} locale="en" />);

    expect(screen.getByTestId('flow-still')).toHaveAttribute('aria-label', 'Caption en');
    expect(container.querySelector('.sg-tok')).toBeNull();
  });
});

describe('FlowStill on a chosen step', () => {
  it('lights the actor of the cover step, and the last step when none is chosen', () => {
    const flow = model('camera-db');
    const first = render(<FlowStill model={{ ...flow, coverStep: 0 }} locale="en" />);
    expect(
      first.container.querySelector(`[data-actor="${flow.steps[0]!.actor}"].on`),
    ).not.toBeNull();
    first.unmount();

    const last = render(<FlowStill model={flow} locale="en" />);
    expect(
      last.container.querySelector(`[data-actor="${flow.steps.at(-1)!.actor}"].on`),
    ).not.toBeNull();
  });
});

describe('FlowPlayer', () => {
  it('writes the texts of the scenario as text, never as markup', () => {
    const { container } = render(<FlowPlayer model={model('envelope')} locale="en" />);

    expect(screen.getByTestId('flow-log')).toHaveTextContent('event 0 <b>x</b>');
    expect(container.querySelector('li b')).toBeNull();
    expect(container.querySelector('script, foreignObject, iframe')).toBeNull();
  });

  it('says the stage is an illustration and names the regions for a screen reader', () => {
    render(<FlowPlayer model={model('envelope', 'vi')} locale="vi" />);

    expect(screen.getByTestId('flow-caption')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByTestId('flow-log')).toHaveAttribute('role', 'log');
    expect(screen.getByText('minh họa, mã là ví dụ')).toBeInTheDocument();
    expect(screen.getByTestId('flow-prev')).toHaveTextContent('Lùi');
    expect(screen.getByTestId('flow-prev')).toBeDisabled();
  });

  it('holds the event while a fault is on, shows the count, and releases it when the fault is off', () => {
    const flow = model('camera-db');
    render(<FlowPlayer model={flow} locale="en" />);

    fireEvent.click(screen.getByTestId('flow-toggle-db-down'));
    for (let i = 0; i < flow.steps.length; i += 1) {
      fireEvent.click(screen.getByTestId('flow-next'));
    }

    expect(screen.getByTestId('flow-held')).toHaveTextContent(/\d+ waiting/);
    expect(screen.getByTestId('flow-caption')).toHaveTextContent('is down');
    expect(screen.getByTestId('flow-stage').getAttribute('class')).toContain('stalled');

    fireEvent.click(screen.getByTestId('flow-toggle-db-down'));

    expect(screen.queryByTestId('flow-held')).toBeNull();
    expect(screen.getByTestId('flow-log')).toHaveTextContent('handled once each');
  });

  it('plays all the steps and stops at the end, and pauses on request', () => {
    vi.useFakeTimers();
    const flow = model('lanes');
    render(<FlowPlayer model={flow} locale="en" />);

    fireEvent.click(screen.getByTestId('flow-play'));
    expect(screen.getByTestId('flow-play')).toHaveTextContent('Pause');
    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(screen.getByTestId('flow-caption')).toHaveTextContent(`Step 2 / ${flow.steps.length}`);

    fireEvent.click(screen.getByTestId('flow-play'));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByTestId('flow-caption')).toHaveTextContent(`Step 2 / ${flow.steps.length}`);

    fireEvent.click(screen.getByTestId('flow-play'));
    act(() => {
      vi.advanceTimersByTime(1700 * (flow.steps.length - 2));
    });
    expect(screen.getByTestId('flow-caption')).toHaveTextContent(
      `Step ${flow.steps.length} / ${flow.steps.length}`,
    );
    expect(screen.getByTestId('flow-play')).toHaveTextContent('Play it all');
  });
});

describe('the static fallback and the before and after cards', () => {
  it('shows the caption as plain text', () => {
    render(<FlowStatic caption="A <i>caption</i>" />);

    expect(screen.getByTestId('flow-static')).toHaveTextContent('A <i>caption</i>');
    expect(screen.getByTestId('flow-static').querySelector('i')).toBeNull();
  });

  it('shows the old value struck out and the new one in bold, each with a hidden label', () => {
    const rows = beforeAfterOf(scenarioFor('lanes'), 'vi');
    const { container } = render(<BeforeAfter rows={rows} locale="vi" />);

    expect(container.querySelector('s')).toHaveTextContent('Trước: 24 giờ');
    expect(container.querySelector('b')).toHaveTextContent('Giờ: 60 phút');
    expect(container.querySelector('h3')).toHaveTextContent('Tốc độ');
  });

  it('shows nothing without rows', () => {
    const { container } = render(<BeforeAfter rows={[]} locale="en" />);

    expect(container).toBeEmptyDOMElement();
  });
});
