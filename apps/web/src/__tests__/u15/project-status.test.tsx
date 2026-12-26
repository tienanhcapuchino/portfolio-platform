import type { ProjectSummary } from '@portfolio/api-client';
import { render, screen, within } from '@testing-library/react';
import { SelectedWork } from '@/components/pages/HomeSections';
import type { Locale } from '@/lib/config';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

const project = (
  status: 'live' | 'done',
  period: { start: string; end: string | null },
): ProjectSummary => ({
  slug: 'a',
  publishedAt: '2026-01-01T00:00:00Z',
  title: { en: 'Title a', vi: 'Tiêu đề a' },
  summary: { en: 'Summary a', vi: 'Tóm tắt a' },
  tags: [],
  metrics: [],
  featured: false,
  cover: null,
  availableLanguages: ['en', 'vi'],
  showcase: { status },
  period,
});

const status = (locale: Locale, item: ProjectSummary) => {
  render(<SelectedWork locale={locale} projects={[item]} />);
  return within(screen.getByTestId('also-built'));
};

/** The "Also built" list says whether a system still runs, from `showcase.status` and not from the end date. */
describe('status of a project in "Also built"', () => {
  it.each([
    ['en', 'In service', 'since 12/2026'],
    ['vi', 'Đang chạy', 'từ 12/2026'],
  ] as const)(
    'a running system, %s: since its first month, also with an end date',
    (locale, label, date) => {
      const list = status(locale, project('live', { start: '2026-12', end: '2026-12' }));

      expect(list.getByText(label)).toBeInTheDocument();
      expect(list.getByText(date)).toBeInTheDocument();
    },
  );

  it.each([
    ['en', 'Completed'],
    ['vi', 'Hoàn thành'],
  ] as const)('a finished one with an end date, %s: both ends of the period', (locale, label) => {
    const list = status(locale, project('done', { start: '2025-02', end: '2026-02' }));

    expect(list.getByText(label)).toBeInTheDocument();
    expect(list.getByText('02/2025 – 02/2026')).toBeInTheDocument();
  });

  it.each([
    ['en', 'Completed'],
    ['vi', 'Hoàn thành'],
  ] as const)('a finished one without an end date, %s: the first month alone', (locale, label) => {
    const list = status(locale, project('done', { start: '2025-02', end: null }));

    expect(list.getByText(label)).toBeInTheDocument();
    expect(list.getByText('02/2025')).toBeInTheDocument();
  });
});
