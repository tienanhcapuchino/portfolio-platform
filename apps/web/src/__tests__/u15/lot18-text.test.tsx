import type { ProjectDetail } from '@portfolio/api-client';
import { render, screen } from '@testing-library/react';
import type { ApiResult } from '@/lib/api/api-fetch';

const content = vi.hoisted(() => ({ getProjects: vi.fn(), getProject: vi.fn() }));
vi.mock('@/lib/api/content', () => content);
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

import ProjectPage from '@/app/[locale]/projects/[slug]/page';
import { labelledMetrics } from '@/lib/content/localized';
import { translator } from '@/lib/i18n';

const L = (en: string | null, vi: string | null) => ({ en, vi });
const ok = <T,>(data: T): ApiResult<T> => ({ kind: 'ok', data, stale: false });

const detail = (label: ReturnType<typeof L>): ProjectDetail => ({
  slug: 'alpha',
  publishedAt: '2026-01-01T00:00:00Z',
  title: L('Alpha', 'Alpha'),
  summary: L('Summary', 'Tóm tắt'),
  tags: [],
  metrics: [{ label, value: '8 months' }],
  featured: false,
  cover: null,
  availableLanguages: ['en', 'vi'],
  body: L('## Problem\n\nWhy.', '## Bài toán\n\nVì sao.'),
  productionSystemBlock: {
    scale: L(null, null),
    architecture: L(null, null),
    tradeOffs: L(null, null),
    measuredResults: L(null, null),
  },
  repositoryUrl: null,
  demoUrl: null,
});

const show = async (locale: string, label = L('Duration', 'Thời gian')) => {
  content.getProject.mockResolvedValue(ok(detail(label)));
  return render(await ProjectPage({ params: Promise.resolve({ locale, slug: 'alpha' }) }));
};

beforeEach(() => {
  content.getProjects.mockResolvedValue(ok([]));
});
afterEach(() => vi.unstubAllEnvs());

describe('lot 18: texts of the review of 28/12', () => {
  it.each([
    ['en', 'Duration'],
    ['en', 'Period'],
    ['vi', 'Thời gian'],
    ['vi', 'Khoảng thời gian'],
  ])('shows the time of the work for the label %s "%s"', async (locale, label) => {
    const { container } = await show(locale, L(label, label));

    expect(container.querySelector('.head, header')).toHaveTextContent('8 months');
  });

  it('writes the thousands of a figure with a dot in Vietnamese and leaves the rest', () => {
    const values = ['5,070', '~40,000', '1,234,567+', '3,5', '1,234.5', '05/2026 - 12/2026', '50+'];
    const metrics = values.map((value) => ({ label: L('n', 'n'), value }));

    expect(labelledMetrics(metrics, 'vi').map((metric) => metric.value)).toEqual([
      '5.070',
      '~40.000',
      '1.234.567+',
      '3,5',
      '1,234.5',
      '05/2026 - 12/2026',
      '50+',
    ]);
    expect(labelledMetrics(metrics, 'en').map((metric) => metric.value)).toEqual(values);
  });

  it('describes the pages in the new words', () => {
    expect(translator('en')('seo.projects.description')).toBe(
      'Case studies of production systems I designed, built or helped build.',
    );
    expect(translator('vi')('seo.projects.description')).toBe(
      'Case study các hệ thống chạy thật mà tôi thiết kế, xây hoặc tham gia xây.',
    );
    expect(translator('vi')('seo.cv.description', { name: 'An' })).toBe(
      'CV của An: kinh nghiệm, học vấn và kỹ năng.',
    );
  });

  it.each([
    ['en', 'Working on something similar? Write to me', '/contact'],
    ['vi', 'Bạn có bài toán tương tự? Viết cho tôi', '/vi/contact'],
  ])('invites a message at the end of a case (%s)', async (locale, text, href) => {
    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');

    await show(locale);

    expect(screen.getByRole('link', { name: text })).toHaveAttribute('href', href);
  });

  it('has no such line while the contact page is off', async () => {
    vi.stubEnv('FEATURE_CONTACT', 'false');

    await show('en');

    expect(screen.queryByTestId('project-write')).toBeNull();
  });
});
