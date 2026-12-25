import { render } from '@testing-library/react';
import type { ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { PersonData } from '@/components/seo/PersonData';
import { orderProjects } from '@/lib/content/project-order';
import { cardShareImage } from '@/lib/page-data';

const page = {
  profile: {
    fullName: { en: 'Tien Anh' },
    headline: { en: '</script><b>Back-end</b>' },
    summary: null,
    avatar: null,
    links: [
      { kind: 'email', label: 'Email', url: 'mailto:a@example.test' },
      { kind: 'github', label: 'GitHub', url: 'https://github.com/example' },
    ],
  },
} as unknown as ProfilePage;

describe('person data of the home page', () => {
  it('tells who the page is about, without the e-mail address and without closing the block', () => {
    const { container } = render(<PersonData locale="en" page={page} />);

    const text = container.querySelector('script[type="application/ld+json"]')!.innerHTML;
    expect(text).not.toContain('<');
    expect(text).not.toContain('example.test');
    expect(JSON.parse(text)).toMatchObject({
      '@type': 'Person',
      name: 'Tien Anh',
      jobTitle: '</script><b>Back-end</b>',
      sameAs: ['https://github.com/example'],
    });
  });
});

describe('share picture', () => {
  it('is the wide card of the site in the language of the page', () => {
    expect(cardShareImage(page, 'vi')).toMatchObject({ publicPath: '/og/vi', wide: true });
  });
});

describe('order of the projects', () => {
  const project = (slug: string, homeCaseOrder: number | null, start: string | null) =>
    ({
      slug,
      showcase: homeCaseOrder === null ? null : { homeCaseOrder },
      period: start ? { start } : null,
    }) as unknown as ProjectSummary;

  it('puts the three cases first, then the others newest first', () => {
    const { ordered } = orderProjects([
      project('old', null, '2022-01'),
      project('second', 2, '2026-01'),
      project('undated', null, null),
      project('new', null, '2026-07'),
      project('first', 1, '2025-01'),
    ]);

    expect(ordered.map((item) => item.slug)).toEqual(['first', 'second', 'new', 'old', 'undated']);
  });
});
