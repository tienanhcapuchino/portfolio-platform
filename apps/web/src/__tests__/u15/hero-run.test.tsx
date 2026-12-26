import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CaseFigure } from '@/components/home/CaseFigures';
import { HeroStage, RUN_STEP_MS } from '@/components/home/HeroStage';

const stops = (container: HTMLElement) =>
  [...container.querySelectorAll('#hz-line li span')].map((span) => span.textContent);
const at = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('#hz-line')!.style.getPropertyValue('--at');

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia;
});
afterEach(() => vi.useRealTimers());

describe('the loan strip of the hero (V19)', () => {
  it('has a title under the heading of the page and stands at its end until it is asked', () => {
    const { container } = render(<HeroStage locale="en" intro={null} />);

    expect(
      screen.getByRole('heading', { level: 2, name: 'What happens when someone borrows a tool?' }),
    ).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(10_000));
    expect(at(container)).toBe('4');
    expect(stops(container)).toEqual([
      'reads the card',
      'passes it on',
      'loan allowed',
      'opens door 03',
      'shows the loan',
    ]);
  });

  it('moves one stop at a time, slowly enough to read, when a tool is borrowed or returned', () => {
    const { container } = render(<HeroStage locale="vi" intro={null} />);

    fireEvent.click(screen.getByRole('button', { name: 'Trả lại' }));

    expect(RUN_STEP_MS).toBe(800);
    expect(at(container)).toBe('0');
    act(() => vi.advanceTimersByTime(RUN_STEP_MS - 1));
    expect(at(container)).toBe('0');
    act(() => vi.advanceTimersByTime(1));
    expect(at(container)).toBe('1');
    act(() => vi.advanceTimersByTime(3 * RUN_STEP_MS));
    expect(at(container)).toBe('4');
    expect(stops(container).slice(0, 3)).toEqual(['nhận thẻ', 'chuyển tin', 'xong lượt mượn']);
    expect(stops(container)[3]).toMatch(/^khóa cửa 0\d$/);
    expect(stops(container)[4]).toBe('món đã về');
  });
});

describe('the portrait of the hero', () => {
  it('keeps its box when the picture fails and the words of alt take its place', () => {
    const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8');
    expect(css).toMatch(/\.w-face \{\s*height: auto;\s*min-height: 0;\s*overflow: hidden;\s*\}/);
  });
});

describe('the figure of the camera case (D2)', () => {
  it('shows two numbers and keeps its name for a screen reader', () => {
    const { container } = render(<CaseFigure figure="nvr" locale="en" />);

    expect(container.querySelector('.dg-nums .was')).toHaveTextContent(
      'about 500 pages read from the recorder',
    );
    expect(container.querySelector('.dg-nums .now')).toHaveTextContent('1 database query');
    expect(container).toHaveTextContent('plus the newest records from the recorder');
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('500 pages of 32');
    expect(container.querySelector('.dg-pages, .dg-now')).toBeNull();
  });

  it('keeps the newest records with the number of today, as two cards side by side', () => {
    const { container } = render(<CaseFigure figure="nvr" locale="en" />);

    expect(container.querySelector('.dg-nums .now')).toHaveTextContent(
      'plus the newest records from the recorder',
    );
    const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8');
    expect(css).toMatch(/\.dg\.pages \.dg-nums p \{[^}]*background: var\(--panel\);/);
  });
});
