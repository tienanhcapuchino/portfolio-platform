// @vitest-environment jsdom
import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CaseBody } from '@/components/pages/CaseSection';
import { ProjectToc, RunSimulation } from '@/components/pages/ProjectToc';
import type { CaseSection } from '@/lib/content/case-body';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const section = (kind: string, markdown: string) =>
  ({ id: kind, kind, title: kind, markdown }) as unknown as CaseSection;

describe('parts of a case study', () => {
  it.each([
    ['problem', 'Same line.\n\nSame line.', 'p'],
    ['decisions', '### Same\n\nOne.\n\n### Same\n\nTwo.', '.dc li'],
    ['did', '- Same\n- Same', '.plain li'],
    ['how', '### Same\n\nText.\n\nText.\n\n### Same\n\nText.', '.w-how article'],
  ])('%s: the same text twice is drawn twice, without a warning', (kind, markdown, parts) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { container } = render(<CaseBody section={section(kind, markdown)} locale="en" />);
    expect(container.querySelectorAll(parts)).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
  });
});

describe('contents of a case study', () => {
  it('marks the part being read for a screen reader too, one at a time', () => {
    let report: (records: unknown[]) => void = () => undefined;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (records: unknown[]) => void) {
          report = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    const items = [
      { id: 'one', label: 'One' },
      { id: 'two', label: 'Two' },
    ];
    const { getByText } = render(<ProjectToc items={items} label="Contents" />);
    const read = (id: string) =>
      act(() => report([{ isIntersecting: true, target: { id: `sec-${id}` } }]));

    read('one');
    expect(getByText('One')).toHaveAttribute('aria-current', 'location');
    read('two');
    expect(getByText('Two')).toHaveAttribute('aria-current', 'location');
    expect(getByText('One')).not.toHaveAttribute('aria-current');
  });

  it('a start that still waits does not happen once the page is left', () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const heading = document.createElement('div');
    heading.innerHTML =
      '<section id="sec-sim"><h2>S</h2></section><button id="flow-play">Play it all</button>';
    document.body.append(heading);
    heading.querySelector('h2')!.scrollIntoView = () => undefined;
    const play = vi.fn();
    heading.querySelector('button')!.onclick = play;
    const { getByText, unmount } = render(<RunSimulation id="sim">Run</RunSimulation>);
    getByText('Run').click();
    unmount();
    vi.advanceTimersByTime(2000);
    heading.remove();
    expect(play).not.toHaveBeenCalled();
  });
});
