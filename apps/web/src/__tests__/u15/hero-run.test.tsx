import { readFileSync } from 'node:fs';
import path from 'node:path';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CaseFigure } from '@/components/home/CaseFigures';
import { FIRST_OUT, toolWallSvg } from '@/components/home/wall';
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
    const { container } = render(
      <HeroStage locale="en" intro={null} wall={toolWallSvg('en', FIRST_OUT)} />,
    );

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
    const { container } = render(
      <HeroStage locale="vi" intro={null} wall={toolWallSvg('vi', FIRST_OUT)} />,
    );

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

// Lot 14 (concept C, decision of the owner): the two numbers of D2 left the cards empty, so each card has its picture again.
describe('the figure of the camera case (concept C)', () => {
  it('tells before and now in words a screen reader reads', () => {
    const { container } = render(<CaseFigure figure="nvr" locale="en" />);

    const [was, now] = Array.from(container.querySelectorAll('.nv-card'));
    expect(was).toHaveTextContent('Before');
    expect(was).toHaveTextContent('About 500 pages');
    expect(was).toHaveTextContent('Each square is one page');
    expect(now).toHaveClass('dk');
    expect(now).toHaveTextContent('Now');
    expect(now).toHaveTextContent('1 query + live data');
    expect(now).toHaveTextContent('records added since the last sync');
    expect(now).toHaveTextContent('30 days of history');
    expect(now).toHaveTextContent('Newest records');
    expect(screen.queryByRole('img')).toBeNull();
    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.getAttribute('focusable')).toBe('false');
    }
    expect(container.querySelector('.nv-days')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws exactly 500 pages in one picture, 50 by 10, and 30 days', () => {
    const { container } = render(<CaseFigure figure="nvr" locale="en" />);

    const grid = container.querySelector('.nv-grid')!;
    const [, , width, height] = grid.getAttribute('viewBox')!.split(' ').map(Number);
    const step = Number(grid.querySelector('pattern')!.getAttribute('width'));
    const gap = step - Number(grid.querySelector('pattern rect')!.getAttribute('width'));
    expect([(width! + gap) / step, (height! + gap) / step]).toEqual([50, 10]);
    expect(container.querySelectorAll('.nv-days > i')).toHaveLength(30);
    expect(container.querySelectorAll('*').length).toBeLessThan(70);
  });

  it('has the words of the owner in Vietnamese', () => {
    const { container } = render(<CaseFigure figure="nvr" locale="vi" />);

    for (const words of [
      'Trước đây',
      'Khoảng 500 trang',
      'Mỗi ô là một trang',
      'Hiện tại',
      '1 truy vấn + dữ liệu mới',
      'Khi lập báo cáo cho nhiều ngày, hệ thống phải đọc từng trang dữ liệu từ đầu ghi, mất đến vài phút.',
      'Chỉ cần một truy vấn để lấy lịch sử đã đồng bộ, rồi đọc thêm từ đầu ghi các bản ghi phát sinh sau lần đồng bộ cuối.',
      'Lịch sử 30 ngày',
      'Từ đầu ghi',
      'Bản ghi mới nhất',
    ]) {
      expect(container).toHaveTextContent(words);
    }
  });
});
