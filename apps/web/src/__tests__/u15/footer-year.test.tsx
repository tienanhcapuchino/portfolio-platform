// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteFooter } from '@/components/layout/SiteFooter';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('the year of the footer (11b)', () => {
  it.each([
    // 23:30 on 31/12 in Ho Chi Minh City.
    ['2026-12-31T16:59:59Z', 2026],
    ['2026-12-31T17:00:00Z', 2027],
    ['2026-12-31T16:30:00Z', 2026],
    // 00:30 on 01/01 there, still 2026 in UTC.
    ['2026-12-31T17:30:00Z', 2027],
  ])('is the year of Ho Chi Minh City at %s', (at, year) => {
    vi.setSystemTime(new Date(at));
    render(<SiteFooter locale="en" siteName="Tien Anh" />);

    expect(screen.getByTestId('footer-copyright')).toHaveTextContent(
      `© ${year} Tien Anh. Built, deployed and run by the owner.`,
    );
  });

  it('is filled into the text the owner saved as well', () => {
    vi.setSystemTime(new Date('2026-12-31T17:30:00Z'));
    render(<SiteFooter locale="vi" siteName="A" copyrightText="{name} {year}" />);

    expect(screen.getByTestId('footer-copyright')).toHaveTextContent('A 2027');
  });
});
