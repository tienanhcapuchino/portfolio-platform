// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';
import { act, createEvent, fireEvent, render } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

const profileOf = vi.hoisted(() => vi.fn());
const address = vi.hoisted(() => ({ path: '/' }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('@/lib/api/content', () => ({ getProfilePage: profileOf }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
  usePathname: () => address.path,
  useRouter: () => router,
}));

import robots, { dynamic as robotsDynamic } from '@/app/robots';
import { FIRST_OUT, toolWallSvg } from '@/components/home/wall';
import { HeroStage } from '@/components/home/HeroStage';
import { SiteNavigation } from '@/components/layout/SiteNavigation';
import { SiteLink } from '@/components/ui/SiteLink';
import { notFoundMetadata } from '@/lib/page-data';

const sheet = (name: string) => readFileSync(path.resolve('src/app', name), 'utf8');

/** Ids, then classes with attributes and pseudo-classes, then elements with pseudo-elements. */
function specificity(selector: string): number {
  let s = selector;
  let extra = 0;
  s = s.replace(/:(?:not|is|has)\(([^()]*)\)/g, (_, inner: string) => {
    extra += Math.max(...inner.split(',').map((part) => specificity(part)));
    return '';
  });
  s = s.replace(/:where\([^()]*\)/g, '');
  const take = (pattern: RegExp) => {
    const found = s.match(pattern)?.length ?? 0;
    s = s.replace(pattern, ' ');
    return found;
  };
  const pseudoElements = take(/::[\w-]+(\([^)]*\))?/g);
  const ids = take(/#[\w-]+/g);
  const classes = take(/\[[^\]]*\]|\.[\w-]+|:[\w-]+(\([^)]*\))?/g);
  const elements = take(/[a-zA-Z][\w-]*/g) + pseudoElements;
  return extra + ids * 1_000_000 + classes * 1000 + elements;
}

const ROOT = /^(?:html|:root)((?:\[[^\]]*\]|\.[\w-]+|:not\(\.light\))*)\s+/;

/** What the dark mode sets and a light rule of the same thing takes back: `selector | property`. */
function lostInDark(css: string, isDark: (root: string) => boolean, media: string | null) {
  interface Entry {
    dark: boolean;
    weight: number;
    order: number;
  }
  const entries = new Map<string, Entry[]>();
  let order = 0;
  postcss.parse(css).walkRules((rule) => {
    const parent = rule.parent as { type: string; name?: string; params?: string } | undefined;
    const inMedia = parent?.type === 'atrule' ? (parent.params ?? '') : null;
    if (inMedia !== null && inMedia !== media) return;
    for (const selector of rule.selectors) {
      const root = ROOT.exec(selector);
      const dark = root !== null && isDark(root[1] ?? '');
      if (inMedia !== null && !dark) continue;
      const rest = selector.replace(ROOT, '').replace(/\s+/g, ' ');
      rule.walkDecls((d) => {
        const key = `${rest} | ${d.prop}`;
        const weight = (d.important ? 1e9 : 0) + specificity(selector);
        entries.set(key, [...(entries.get(key) ?? []), { dark, weight, order: order++ }]);
      });
    }
  });
  const lost: string[] = [];
  for (const [key, list] of entries) {
    if (!list.some((e) => e.dark)) continue;
    const winner = [...list].sort((a, b) => b.weight - a.weight || b.order - a.order)[0];
    if (!winner?.dark) lost.push(key);
  }
  return lost;
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('lang');
});

describe('what the second review against the prototype found', () => {
  it('lets a dark rule lose to a light one only where it does in the prototype', () => {
    const html = readFileSync(
      path.resolve('../../docs/public-site-redesign/v2/prototype.html'),
      'utf8',
    );
    const prototype = html.slice(html.indexOf('<style>') + 7, html.indexOf('</style>'));
    const allowed = new Set(lostInDark(prototype, (root) => root.includes('.night'), null));
    const css = sheet('site-v7.css');
    const byButton = lostInDark(css, (root) => root.includes('.dark'), null);
    const bySystem = lostInDark(
      css,
      (root) => root.includes(':not(.light)'),
      '(prefers-color-scheme: dark)',
    );
    expect(byButton.filter((key) => !allowed.has(key))).toEqual([]);
    expect(bySystem.filter((key) => !allowed.has(key))).toEqual([]);
    expect(allowed.has('.rm-s.fl::before | background')).toBe(false);
  });

  it('draws the ring of the mark in dark mode, by the button and by the system', () => {
    const rings = sheet('frame.css').match(
      /:root(?:\.dark|:not\(\.light\)) \.brand i \{\s*box-shadow: inset 0 0 0 1px #3a4047;/g,
    );
    expect(rings).toHaveLength(2);
  });

  it('lets the blurred copy behind a cover be wider than its frame', () => {
    expect(sheet('shared.css')).toMatch(/\.pd-cover \.pic \.pd-fill \{\s*max-width: none;/);
  });

  it.each(['en', 'vi'] as const)(
    'takes the wrench off the board on the server, and the script changes nothing (%s)',
    async (locale) => {
      window.matchMedia ??= (() => ({ matches: true })) as unknown as typeof window.matchMedia;
      const box = document.createElement('div');
      document.body.append(box);
      box.innerHTML = renderToString(
        <HeroStage locale={locale} intro={null} wall={toolWallSvg(locale, FIRST_OUT)} />,
      );
      const out = () =>
        [...box.querySelectorAll<SVGGElement>('.tl.out')].map((g) => ({ ...g.dataset }));
      expect(out()).toEqual([{ i: '2', k: 'wr' }]);

      const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const root = await act(async () =>
        hydrateRoot(
          box,
          <HeroStage locale={locale} intro={null} wall={toolWallSvg(locale, FIRST_OUT)} />,
        ),
      );
      expect(out()).toEqual([{ i: '2', k: 'wr' }]);
      expect(errors).not.toHaveBeenCalled();
      await act(async () => root.unmount());
      box.remove();
    },
  );

  it('names the tab of a page that is not found, in both languages', async () => {
    profileOf.mockResolvedValue({
      kind: 'ok',
      data: { profile: { fullName: { en: 'Name Of The Owner', vi: 'Tên Chủ Trang' } } },
    });
    expect(await notFoundMetadata('en')).toEqual({
      title: { absolute: 'Not found · Name Of The Owner' },
    });
    expect(await notFoundMetadata('vi')).toEqual({
      title: { absolute: 'Không tìm thấy · Tên Chủ Trang' },
    });
  });

  it('gives the focus ring at least 3:1 in every theme, light and dark', () => {
    for (const name of ['site-v7.css', 'shared.css']) {
      expect(sheet(name)).not.toContain('outline: 3px solid var(--signal)');
      expect(sheet(name)).toContain('outline: 3px solid var(--acc)');
    }
    let measured = 0;
    postcss.parse(sheet('tokens-v7.css')).walkRules((rule) => {
      const colour = new Map<string, string>();
      rule.walkDecls(/^--(acc|paper)$/, (d) => {
        colour.set(d.prop, d.value);
      });
      const ring = colour.get('--acc');
      const page = colour.get('--paper');
      if (!ring || !page) return;
      expect(contrast(ring, page), rule.selector).toBeGreaterThanOrEqual(3);
      measured += 1;
    });
    // Five themes: light, dark by the system and dark by the button, each for the page and for the dark blocks.
    expect(measured).toBe(30);
  });

  it('writes robots.txt per request, with the address of the running site', () => {
    expect(robotsDynamic).toBe('force-dynamic');
    vi.stubEnv('SITE_URL', 'https://site.example');
    expect(robots().sitemap).toBe('https://site.example/sitemap.xml');
    vi.unstubAllEnvs();
  });

  it('keeps the language of the document right when it changes without a new document', () => {
    const { rerender } = render(<SiteNavigation />);
    expect(document.documentElement.lang).toBe('en');
    address.path = '/vi/projects';
    rerender(<SiteNavigation />);
    expect(document.documentElement.lang).toBe('vi');
    address.path = '/';
  });

  it('opens a plain click through the router and leaves every other click to the browser', () => {
    router.push.mockClear();
    const { getByText } = render(
      <>
        <SiteNavigation />
        <SiteLink href="/projects">
          <span>Projects</span>
        </SiteLink>
        <SiteLink href="/vi" scroll={false}>
          VI
        </SiteLink>
        <SiteLink href="/cv" target="_blank">
          New tab
        </SiteLink>
        <a href="/rss.xml">Feed</a>
      </>,
    );
    // jsdom cannot open a page: what the browser is left to do is stopped after our listener has seen it.
    const taken = (text: string, init: MouseEventInit = {}) => {
      let prevented = false;
      const last = (event: Event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      };
      window.addEventListener('click', last, { once: true });
      const element = getByText(text);
      fireEvent(element, createEvent.click(element, init));
      return prevented;
    };
    expect(taken('Projects')).toBe(true);
    expect(taken('VI')).toBe(true);
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      expect(taken('Projects', init)).toBe(false);
    }
    expect(taken('New tab')).toBe(false);
    expect(taken('Feed')).toBe(false);
    expect(router.push.mock.calls).toEqual([
      ['/projects', { scroll: true }],
      ['/vi', { scroll: false }],
    ]);
  });

  it('opens every page of the site through the router, never with a plain anchor', () => {
    const plain: string[] = [];
    const walk = (folder: string) => {
      for (const entry of readdirSync(folder, { withFileTypes: true })) {
        const file = path.join(folder, entry.name);
        if (entry.isDirectory()) {
          if (entry.name !== '__tests__') walk(file);
        } else if (
          file.endsWith('.tsx') &&
          /<a\s[^>]*?href=\{(localizedPath|pathInOtherLanguage)\(/.test(readFileSync(file, 'utf8'))
        ) {
          plain.push(file);
        }
      }
    };
    walk(path.resolve('src'));
    expect(plain).toEqual([]);
  });
});
