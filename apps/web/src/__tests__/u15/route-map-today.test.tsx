import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExperienceRoute } from '@/components/pages/HomeSections';

/** Only what the map reads. */
function page(): Parameters<typeof ExperienceRoute>[0]['page'] {
  const label = (text: string) => ({ en: text, vi: text });
  return {
    profile: {
      showcase: {
        routeMap: [
          // Running work, saved until 12/2026.
          {
            label: label('Running'),
            fromYear: 2025,
            fromMonth: 10,
            toYear: 2026,
            toMonth: 12,
            now: true,
          },
          { label: label('Open'), fromYear: 2026, fromMonth: 3 },
          // A milestone that is past: it keeps its month.
          { label: label('Factory'), fromYear: 2026, fromMonth: 7, toYear: 2026, toMonth: 12 },
          { label: label('NVR'), fromYear: 2026, fromMonth: 9, toYear: 2026, toMonth: 12 },
        ],
      },
    },
    experiences: [
      {
        kind: 'work',
        organization: label('A'),
        role: label('Developer'),
        startMonth: '2025-10',
        endMonth: null,
        hideDates: false,
        description: null,
        achievements: [],
      },
    ],
  } as unknown as Parameters<typeof ExperienceRoute>[0]['page'];
}

function draw(at: string) {
  vi.setSystemTime(new Date(at));
  render(<ExperienceRoute locale="en" page={page()} />);
  const map = screen.getByTestId('route-map');
  const left = (element: Element) => Number.parseFloat((element as HTMLElement).style.left);
  // A bar runs from `left` over `calc(to - from)`; the browser of the test may already have done the subtraction.
  const bar = (name: string) => {
    const element = [...map.querySelectorAll<HTMLElement>('.rm-s')].find(
      (node) => node.textContent === name,
    )!;
    const numbers = [...element.style.width.matchAll(/[\d.]+(?=%)/g)].map((m) => Number(m[0]));
    const width = numbers.length === 2 ? numbers[0]! - numbers[1]! : numbers[0]!;
    const from = left(element);
    return { from, to: Number((from + width).toFixed(2)) };
  };
  const years = [...map.querySelectorAll('.rm-y')];
  return { today: left(map.querySelector('.rm-today')!), bar, years, left };
}

/** The place of a month, as the map draws it when it ends one month after `last`. */
const place = (year: number, month: number, lastYear: number, lastMonth: number) => {
  const index = year * 12 + month - 1;
  const brk = 2025 * 12 + 6;
  const end = lastYear * 12 + lastMonth;
  return Number((34 + ((index - brk) / (end - brk)) * 66).toFixed(2));
};

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

describe('the marker of today on the route map (10a)', () => {
  it('is the picture of the prototype in 12/2026', () => {
    const map = draw('2026-12-15T03:00:00Z');

    expect(map.today).toBe(place(2026, 12, 2026, 12));
    expect(map.today).toBeCloseTo(96.33, 2);
    expect(map.years.map((year) => year.textContent)).toEqual(['2023', '2024', '2025', '2026']);
    expect(map.years.map((year) => year.className)).toEqual(['rm-y', 'rm-y', 'rm-y', 'rm-y']);
    for (const name of ['Running', 'Open', 'Factory']) {
      expect(map.bar(name).to).toBe(map.today);
    }
  });

  it('follows the month of Ho Chi Minh City: running work reaches it, a past milestone stays', () => {
    // 18:00 UTC on 31/12 is already January there.
    const map = draw('2026-12-31T18:00:00Z');

    expect(map.today).toBe(place(2027, 1, 2027, 1));
    expect(map.bar('Running').to).toBe(map.today);
    expect(map.bar('Open').to).toBe(map.today);
    expect(map.bar('Factory').to).toBe(place(2026, 12, 2027, 1));
    expect(map.years.map((year) => year.textContent)).toContain('2027');
    // The new year starts where the marker is: its figures give way to the word.
    expect(map.years.at(-1)).toHaveClass('under');
  });

  it.each([
    ['2026-12-31T17:00:00Z', 1],
    ['2027-01-31T17:00:00Z', 2],
    ['2027-01-10T03:00:00Z', 1],
    ['2027-02-10T03:00:00Z', 2],
  ] as const)('keeps the new year clear of the word of today at %s (11d)', (at, month) => {
    const map = draw(at);
    const newYear = map.years.at(-1)!;

    expect(map.today).toBe(place(2027, month, 2027, month));
    expect(newYear.textContent).toBe('2027');
    expect(newYear).toHaveClass('under');
    expect(map.bar('Running').to).toBe(map.today);
    expect(map.bar('Open').to).toBe(map.today);
    for (const name of ['Factory', 'NVR']) {
      expect(map.bar(name).to).toBe(place(2026, 12, 2027, month));
    }
    for (const name of ['Running', 'Open', 'Factory', 'NVR']) {
      expect(map.bar(name).to).toBeLessThanOrEqual(100);
    }
    expect(map.today).toBeLessThanOrEqual(100);
  });

  it('moves on in 06/2027 and draws nothing past the edge', () => {
    const map = draw('2027-06-10T03:00:00Z');

    expect(map.today).toBe(place(2027, 6, 2027, 6));
    expect(map.today).toBeLessThan(100);
    expect(map.bar('Running').to).toBe(map.today);
    expect(map.bar('Factory').to).toBe(place(2026, 12, 2027, 6));
    expect(map.bar('Factory').to).toBeLessThan(map.today);
    expect(map.years.at(-1)).toHaveClass('near');
    for (const year of map.years) {
      expect(map.left(year)).toBeLessThanOrEqual(100);
    }
  });
});
