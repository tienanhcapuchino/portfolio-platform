// @vitest-environment node
import type { ProjectSummary } from '@portfolio/api-client';
import {
  apiBaseUrl,
  defaultSiteName,
  features,
  internalHosts,
  isLocale,
  productionCaseStudySlug,
  siteUrl,
  umami,
} from '@/lib/config';
import {
  cardMetrics,
  distinctTags,
  experiencesOf,
  featuredProjects,
  formatMonth,
  hasLocale,
  linkOfKind,
  pick,
  projectsFor,
  skillGroupsOf,
  displayMetricValue,
  stripMetrics,
} from '@/lib/content/localized';
import { en } from '@/lib/i18n/en';
import { languageName, messageKeys, translator } from '@/lib/i18n';
import {
  isNeutralPath,
  localeOfPath,
  localizedPath,
  otherLocale,
  stripLocale,
} from '@/lib/locale-path';
import { headingSlug, topHeadings } from '@/lib/content/headings';
import { buildMetadata, firstParagraph, truncateDescription } from '@/lib/seo';
import { renderSitemap, sitemapEntries } from '@/lib/sitemap';
import { assertRevalidateSecret } from '@/lib/startup';

afterEach(() => vi.unstubAllEnvs());

const L = (en: string | null, vi: string | null) => ({ en, vi });
const project = (
  slug: string,
  title = L('T', 'Tv'),
  featured = true,
  tags: string[] = ['a'],
): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title,
  summary: L('s', 's'),
  tags,
  metrics: [
    { label: L('RPS', null), value: '10' },
    { label: L('B', 'B'), value: ' ' },
    { label: L('C', 'C'), value: '3' },
  ],
  featured,
  cover: null,
  availableLanguages: ['en', 'vi'],
});

describe('i18n', () => {
  it('has exactly the same keys in both languages', () => {
    expect(messageKeys('vi')).toEqual(messageKeys('en'));
    expect(messageKeys('en')).toEqual(Object.keys(en).sort());
  });

  it('has no empty text', () => {
    for (const locale of ['en', 'vi'] as const) {
      const t = translator(locale);
      for (const key of Object.keys(en) as (keyof typeof en)[]) {
        expect(t(key).trim()).not.toBe('');
      }
    }
  });

  it('fills placeholders and leaves unknown ones', () => {
    expect(translator('en')('footer.copyright', { name: 'A' })).toBe(
      '© {year} A. Built, deployed and run by the owner.',
    );
    expect(translator('en')('footer.copyright', { year: 2026 })).toBe(
      '© 2026 {name}. Built, deployed and run by the owner.',
    );
    expect(languageName('vi', 'en')).toBe('Tiếng Việt');
  });
});

describe('locale paths', () => {
  it('reads the language of the path alone', () => {
    expect(localeOfPath('/vi')).toBe('vi');
    expect(localeOfPath('/vi/projects')).toBe('vi');
    expect(localeOfPath('/vietnam')).toBe('en');
    expect(localeOfPath('/')).toBe('en');
  });

  it('strips and builds paths', () => {
    expect(stripLocale('/vi')).toBe('/');
    expect(stripLocale('/vi/cv')).toBe('/cv');
    expect(stripLocale('/en/cv')).toBe('/cv');
    expect(stripLocale('/cv')).toBe('/cv');
    expect(localizedPath('en', '/cv')).toBe('/cv');
    expect(localizedPath('vi', '/')).toBe('/vi');
    expect(localizedPath('vi', 'cv')).toBe('/vi/cv');
    expect(otherLocale('en')).toBe('vi');
    expect(isNeutralPath('/internal/revalidate')).toBe(true);
    expect(isNeutralPath('/internals')).toBe(false);
  });
});

describe('config', () => {
  it('has safe defaults', () => {
    expect(features()).toEqual({ blog: false, contact: false, rss: false });
    expect(apiBaseUrl()).toBe('http://localhost:5000');
    expect(siteUrl()).toBe('http://localhost:3000');
    expect(defaultSiteName()).toBe('Portfolio');
    expect(productionCaseStudySlug()).toBe('portfolio-platform');
    expect(umami()).toBeNull();
    expect(internalHosts()).toEqual(['web', 'localhost', '127.0.0.1']);
    expect(isLocale('vi')).toBe(true);
    expect(isLocale('fr')).toBe(false);
  });

  it('reads the environment', () => {
    vi.stubEnv('FEATURE_BLOG', 'true');
    vi.stubEnv('FEATURE_RSS', '1');
    vi.stubEnv('API_INTERNAL_URL', 'http://api:8080/');
    vi.stubEnv('SITE_URL', 'https://x.example/');

    expect(features()).toEqual({ blog: true, contact: false, rss: true });
    expect(apiBaseUrl()).toBe('http://api:8080');
    expect(siteUrl()).toBe('https://x.example');
  });

  it('turns Umami on only with both values and a web address', () => {
    vi.stubEnv('UMAMI_WEBSITE_ID', 'abc');
    expect(umami()).toBeNull();
    vi.stubEnv('UMAMI_SCRIPT_ORIGIN', 'ftp://x');
    expect(umami()).toBeNull();
    vi.stubEnv('UMAMI_SCRIPT_ORIGIN', 'not a url');
    expect(umami()).toBeNull();
    vi.stubEnv('UMAMI_SCRIPT_ORIGIN', 'https://stats.example.com/ignored');
    expect(umami()).toEqual({
      websiteId: 'abc',
      origin: 'https://stats.example.com',
      scriptUrl: 'https://stats.example.com/script.js',
    });
  });
});

describe('localized content', () => {
  it('picks a language without falling back to the other one', () => {
    expect(pick(L('a', null), 'en')).toBe('a');
    expect(pick(L('a', null), 'vi')).toBeNull();
    expect(pick(L('a', '  '), 'vi')).toBeNull();
    expect(pick(undefined, 'en')).toBeNull();
  });

  it('keeps the projects of a language, the featured ones, at most three', () => {
    const all = [
      project('a'),
      project('b', L('x', null)),
      project('c', L('x', 'y'), false),
      project('d'),
      project('e'),
      project('f'),
    ];

    expect(projectsFor(all, 'vi').map((p) => p.slug)).toEqual(['a', 'c', 'd', 'e', 'f']);
    expect(featuredProjects(all, 'vi').map((p) => p.slug)).toEqual(['a', 'd', 'e']);
    expect(hasLocale(all[1], 'vi')).toBe(false);
  });

  it('shows only metrics with a label in the language and a value', () => {
    const p = project('a');

    expect(cardMetrics(p.metrics, 'vi')).toEqual([{ label: 'C', value: '3' }]);
    expect(cardMetrics(p.metrics, 'en')).toHaveLength(2);
    expect(stripMetrics([p, project('b')], 'en').map((m) => m.slug)).toEqual(['a', 'b', 'a', 'b']);
    expect(stripMetrics([project('x', L(null, 'v'))], 'en')).toEqual([]);
    // Up to four figures reach the strip, even when each of the featured projects brings two.
    expect(stripMetrics([p, project('b'), project('c')], 'en')).toHaveLength(4);
  });

  it('gives the strip the first figure of each featured project before any second one', () => {
    const many = (slug: string, count: number): ProjectSummary => ({
      ...project(slug),
      metrics: Array.from({ length: count }, (_, index) => ({
        label: L(`${slug}${index}`, null),
        value: `${index}`,
      })),
    });

    // The first project has four figures, yet it does not fill the strip.
    expect(
      stripMetrics([many('a', 4), many('b', 2), many('c', 1)], 'en').map((m) => m.label),
    ).toEqual(['a0', 'b0', 'c0', 'a1']);
    expect(stripMetrics([many('a', 1)], 'en').map((m) => m.label)).toEqual(['a0']);
    expect(stripMetrics([many('a', 0), many('b', 2)], 'en').map((m) => m.label)).toEqual([
      'b0',
      'b1',
    ]);
    expect(stripMetrics([], 'en')).toEqual([]);
  });

  it('writes a date range with an en dash and leaves other values alone', () => {
    expect(displayMetricValue('05/2026 - 12/2026')).toBe('05/2026 – 12/2026');
    expect(displayMetricValue('3,000+')).toBe('3,000+');
    expect(displayMetricValue('a-b')).toBe('a-b');
  });

  it('builds experience and skill lists in the language', () => {
    const experiences = [
      {
        kind: 'work',
        organization: L('A', 'A'),
        role: L('R', 'R'),
        startMonth: '2020-03',
        endMonth: null,
        description: L('d', null),
        achievements: [L('x', null), L('y', 'y')],
        hideDates: false,
      },
      {
        kind: 'work',
        organization: L('B', null),
        role: L('R', 'R'),
        startMonth: '2019-01',
        endMonth: '2020-02',
        description: L(null, null),
        achievements: [],
        hideDates: false,
      },
      {
        kind: 'education',
        organization: L('U', 'U'),
        role: L('D', 'D'),
        startMonth: '2015-09',
        endMonth: '2019-06',
        description: L(null, null),
        achievements: [],
        hideDates: false,
      },
    ];

    expect(experiencesOf(experiences, 'work', 'vi')).toHaveLength(1);
    expect(experiencesOf(experiences, 'work', 'vi')[0].achievements).toEqual(['y']);
    expect(experiencesOf(experiences, 'work', 'vi')[0].description).toBeNull();
    expect(experiencesOf(experiences, 'education', 'en')).toHaveLength(1);

    const skills = [
      { name: L('C#', 'C#'), group: L('Backend', 'Hậu cần') },
      { name: L('Go', null), group: L('Backend', 'Hậu cần') },
      { name: L('SQL', 'SQL'), group: L(null, null) },
    ];
    expect(skillGroupsOf(skills, 'en')).toEqual([
      { group: 'Backend', skills: ['C#', 'Go'] },
      { group: null, skills: ['SQL'] },
    ]);
    expect(skillGroupsOf(skills, 'vi')[0].skills).toEqual(['C#']);
  });

  it('finds links, formats months and lists tags once', () => {
    expect(linkOfKind([{ kind: 'github', label: null, url: 'u' }], 'github')?.url).toBe('u');
    expect(linkOfKind([], 'github')).toBeUndefined();
    expect(formatMonth('2020-03-01')).toBe('03/2020');
    expect(formatMonth(null)).toBe('');
    expect(formatMonth('soon')).toBe('soon');
    expect(
      distinctTags([
        project('a', undefined, true, ['x', 'y']),
        project('b', undefined, true, ['y', 'z']),
      ]),
    ).toEqual(['x', 'y', 'z']);
  });
});

describe('seo', () => {
  it('cuts descriptions to 160 characters with an ellipsis', () => {
    expect(truncateDescription('a  b')).toBe('a b');
    const cut = truncateDescription('word '.repeat(60));
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut.endsWith('…')).toBe(true);
  });

  it('takes the first paragraph of Markdown as plain text', () => {
    const markdown =
      '# Title\n\n```\ncode\n```\n\nSome **bold** [link](http://x) text\nsecond line\n\n- item';

    expect(firstParagraph(markdown)).toBe('Some bold link text second line');
    expect(firstParagraph('# only heading')).toBeNull();
    expect(firstParagraph(null)).toBeNull();
    expect(firstParagraph('![i](x)')).toBeNull();
  });

  it('writes a canonical without query and alternates only when both languages exist', () => {
    const both = buildMetadata({
      locale: 'vi',
      path: '/projects/x',
      title: 't',
      description: 'd',
      available: ['en', 'vi'],
    });
    const one = buildMetadata({
      locale: 'en',
      path: '/x',
      title: 't',
      description: 'd',
      noindex: true,
    });

    expect(both.alternates?.canonical).toBe('http://localhost:3000/vi/projects/x');
    expect(both.alternates?.languages).toEqual({
      en: 'http://localhost:3000/projects/x',
      vi: 'http://localhost:3000/vi/projects/x',
      'x-default': 'http://localhost:3000/projects/x',
    });
    expect(one.alternates?.languages).toBeUndefined();
    expect(one.robots).toEqual({ index: false, follow: false });
  });
});

describe('open graph and twitter card', () => {
  it('writes the title, address, language and picture of a shared link', () => {
    const metadata = buildMetadata({
      locale: 'vi',
      path: '/projects/x',
      title: 'Tiêu đề',
      description: 'Mô tả',
      available: ['en', 'vi'],
      image: { publicPath: '/media/abc.webp', alt: 'Bìa', wide: true },
    });

    expect(metadata.openGraph).toMatchObject({
      type: 'website',
      url: 'http://localhost:3000/vi/projects/x',
      title: 'Tiêu đề',
      description: 'Mô tả',
      locale: 'vi_VN',
      alternateLocale: ['en_US'],
      images: [{ url: 'http://localhost:3000/media/abc.webp', alt: 'Bìa' }],
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      title: 'Tiêu đề',
      images: [{ url: 'http://localhost:3000/media/abc.webp' }],
    });
  });

  it('is a plain summary card without a picture, and a square picture is not a large card', () => {
    const none = buildMetadata({ locale: 'en', path: '/x', title: 't', description: 'd' });
    const square = buildMetadata({
      locale: 'en',
      path: '/x',
      title: 't',
      description: 'd',
      image: { publicPath: '/media/a.webp' },
    });

    expect(none.twitter).toMatchObject({ card: 'summary' });
    expect(none.openGraph).not.toHaveProperty('images');
    expect(none.openGraph).not.toHaveProperty('alternateLocale');
    expect(square.twitter).toMatchObject({ card: 'summary' });
    expect(square.openGraph?.images).toEqual([{ url: 'http://localhost:3000/media/a.webp' }]);
  });
});

describe('headings of a text', () => {
  it('lists the highest headings with anchors, outside code, and makes repeated titles unique', () => {
    const source = [
      '## Problem',
      'text',
      '```',
      '## not a heading',
      '```',
      '### Detail',
      '## Key **decisions**',
      '## Problem',
      '## Đánh đổi',
    ].join('\n');

    expect(topHeadings(source)).toEqual([
      { text: 'Problem', id: 'section-problem', line: 1 },
      { text: 'Key decisions', id: 'section-key-decisions', line: 7 },
      { text: 'Problem', id: 'section-problem-2', line: 8 },
      { text: 'Đánh đổi', id: 'section-danh-doi', line: 9 },
    ]);
    expect(topHeadings('no heading')).toEqual([]);
    expect(topHeadings(null)).toEqual([]);
    expect(headingSlug('  !!  ')).toBe('');
  });
});

describe('sitemap', () => {
  it('lists the pages and each project in the languages it has, with alternates', () => {
    const xml = renderSitemap(
      sitemapEntries([project('a'), project('b', L('x', null)), project('c', L(null, null))]),
      'https://x.example',
    );

    expect(xml).toContain('<loc>https://x.example/vi/projects/a</loc>');
    expect(xml).toContain('hreflang="x-default" href="https://x.example/projects/a"');
    expect(xml).toContain('<loc>https://x.example/projects/b</loc>');
    expect(xml).not.toContain('/vi/projects/b');
    expect(xml).not.toContain('/projects/c');
    expect(xml).not.toContain('/blog');
  });

  it('adds the blog only when it is on and escapes XML', () => {
    vi.stubEnv('FEATURE_BLOG', 'true');

    expect(renderSitemap(sitemapEntries([]), 'https://x.example')).toContain('/blog');
    expect(renderSitemap([{ path: '/a&b', locales: ['en'] }], 'https://x.example')).toContain(
      '/a&amp;b',
    );
  });
});

describe('startup', () => {
  it('requires a secret of 32 characters in production only', () => {
    expect(() => assertRevalidateSecret({ NODE_ENV: 'development' })).not.toThrow();
    expect(() =>
      assertRevalidateSecret({ NODE_ENV: 'production', NEXT_PHASE: 'phase-production-build' }),
    ).not.toThrow();
    expect(() =>
      assertRevalidateSecret({ NODE_ENV: 'production', REVALIDATE_SECRET: 'short' }),
    ).toThrow(/REVALIDATE_SECRET/);
    expect(() => assertRevalidateSecret({ NODE_ENV: 'production' })).toThrow(/at least 32/);
    expect(() =>
      assertRevalidateSecret({ NODE_ENV: 'production', REVALIDATE_SECRET: 'x'.repeat(32) }),
    ).not.toThrow();
  });

  it('never puts the value in the error', () => {
    try {
      assertRevalidateSecret({ NODE_ENV: 'production', REVALIDATE_SECRET: 'tiny-secret-value' });
    } catch (error) {
      expect(String(error)).not.toContain('tiny-secret-value');
    }
  });
});
