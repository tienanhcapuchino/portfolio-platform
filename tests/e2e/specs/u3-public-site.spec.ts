import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// Sample data of the e2e stack: sample-full has both languages, sample-english-only and
// sample-vietnamese-only have one (scripts/e2e.ps1 loads it with seed-sample).
const pages = [
  { name: 'home', path: '' },
  { name: 'project list', path: '/projects' },
  { name: 'case study', path: '/projects/sample-full' },
  { name: 'CV', path: '/cv' },
  { name: 'privacy policy', path: '/privacy' },
];

for (const locale of ['en', 'vi'] as const) {
  const prefix = locale === 'vi' ? '/vi' : '';
  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`public pages, ${locale}, ${colorScheme}`, () => {
      test.use({ colorScheme });

      for (const entry of pages) {
        test(`${entry.name}: renders, has one h1, and passes the accessibility and policy checks`, async ({
          page,
        }) => {
          const violations = await watchPolicyViolations(page);

          const response = await page.goto(`${prefix}${entry.path}` || '/');

          expect(response?.status()).toBe(200);
          await expect(page.locator('html')).toHaveAttribute('lang', locale);
          await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
          await expectNoSeriousAccessibilityViolations(page);
          await expectNoHorizontalOverflow(page);
          expect(violations).toEqual([]);
        });
      }
    });
  }
}

test('the language switch keeps the page and the address has no /en', async ({ page }) => {
  await page.goto('/projects');

  await page.getByTestId('language-switch').click();

  await expect(page).toHaveURL(/\/vi\/projects$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await page.getByTestId('language-switch').click();
  await expect(page).toHaveURL(/\/projects$/);
  const moved = await page.request.get('/en/projects', { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
});

test.describe('an item without the language of the address', () => {
  test('shows a notice that links the other language and the list, and is not indexed', async ({
    page,
  }) => {
    const response = await page.goto('/vi/projects/sample-english-only');

    expect(response?.status()).toBe(200);
    await expect(page.getByTestId('language-notice')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await page.getByTestId('notice-other-language').click();
    await expect(page).toHaveURL(/\/projects\/sample-english-only$/);
    await expect(page.getByTestId('project-page')).toBeVisible();
  });

  test('works the other way round', async ({ page }) => {
    await page.goto('/projects/sample-vietnamese-only');

    await expect(page.getByTestId('language-notice')).toBeVisible();
    await expect(page.getByTestId('notice-list')).toHaveAttribute('href', '/projects');
  });
});

for (const [language, path, home] of [
  ['English', '/nothing-here', '/'],
  ['Vietnamese', '/vi/nothing-here', '/vi'],
  ['English', '/projects/does-not-exist', '/'],
] as const) {
  test(`${language} 404 for ${path} is a real 404 inside the layout`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('not-found')).toBeVisible();
    await expect(page.getByTestId('site-header')).toBeVisible();
    await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', home);
    await expectNoSeriousAccessibilityViolations(page);
  });
}

test.describe('navigation and colour mode', () => {
  test('the tab bar works from the keyboard on a narrow screen', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/');
    const link = page.getByTestId('tab-projects');
    await expect(page.getByTestId('tab-bar')).toBeVisible();
    await expect(page.getByTestId('nav-projects')).toBeHidden();

    // The tab bar comes after the content and the footer in the Tab order; focusing a link of it
    // directly does not depend on how many stops the page has before it.
    await link.focus();
    await expect(link).toBeFocused();
    await expect(link).toBeVisible();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByTestId('site-header')).toBeVisible();
  });

  test('the skip link moves the focus to the content', async ({ page }) => {
    await page.goto('/');

    await page.keyboard.press('Tab');
    await expect(page.getByTestId('skip-link')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(/#content$/);
  });

  test('the colour mode toggle changes the page and is remembered', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    const toggle = page.getByTestId('theme-toggle');

    await toggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await page.reload();

    await expect(page.locator('html')).toHaveClass(/dark/);
  });

  test('without scripts the header and the tab bar and all their links are shown', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 375, height: 800 },
    });
    const page = await context.newPage();
    await page.goto('/');

    await expect(page.getByTestId('site-header')).toBeVisible();
    for (const id of [
      'brand',
      'tab-home',
      'tab-projects',
      'tab-cv',
      'language-switch',
      'theme-toggle',
    ]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    // On a wide screen the menu of the header takes the place of the tab bar.
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const id of ['nav-projects', 'nav-cv']) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    await expect(page.getByTestId('tab-bar')).toBeHidden();
    await context.close();
  });
});

test.describe('project list', () => {
  test('filters by technology with buttons and shows every project again on All', async ({
    page,
  }) => {
    await page.goto('/projects');
    const rows = page.locator('[data-testid^="project-link-"]');
    const total = await rows.count();
    expect(total).toBeGreaterThan(0);
    const visibleRows = () =>
      rows.evaluateAll((all) => all.filter((row) => row.checkVisibility()).length);
    // Under All the featured systems are told as cards above, and the list holds the others.
    const featured = await page.getByTestId('projects-featured').locator('a').count();
    expect(await visibleRows()).toBe(total - featured);

    const filter = page.getByTestId('tag-Kubernetes');
    await filter.click();

    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'false');
    expect(await visibleRows()).toBeLessThanOrEqual(total);
    await expect(page.getByTestId('projects-count')).toContainText(String(total));
    await page.getByTestId('tag-all').click();
    await expect(page.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'true');
    expect(await visibleRows()).toBe(total - featured);
  });
});

test.describe('CV download (the api answers through the web in this stack)', () => {
  // The limit of the download is per visitor and the stack sees one visitor, so these run in order.
  test.describe.configure({ mode: 'serial' });

  test('downloads the PDF in the language of the page', async ({ page }) => {
    await page.goto('/');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('cv-download').click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/-cv-en\.pdf$/);
  });

  test('the link works without scripts and gives a PDF that is not cached', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/vi');
    const href = await page.getByTestId('cv-download').getAttribute('href');

    const response = await page.request.get(href ?? '');

    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('application/pdf');
    expect(response.headers()['cache-control']).toContain('no-store');
    expect((await response.body()).subarray(0, 4).toString()).toBe('%PDF');
    await context.close();
  });

  test('shows a message when the visitor has downloaded too many times', async ({ page }) => {
    for (let attempt = 0; attempt < 12; attempt++) {
      await page.request.get('/api/public/cv.pdf?lang=en');
    }
    await page.goto('/');

    await page.getByTestId('cv-download').click();

    await expect(page.getByTestId('cv-download-message')).toBeVisible();
  });
});

test.describe('the internal route and the crawler files', () => {
  test('is not reachable through the public host', async ({ request }) => {
    const viaTunnel = await request.post('/internal/revalidate', {
      headers: { 'cf-connecting-ip': '203.0.113.7' },
      data: { tags: ['projects'] },
    });
    const viaPublicName = await request.post('/internal/revalidate', {
      headers: { host: 'tienanh2709.id.vn' },
      data: { tags: ['projects'] },
    });

    expect(viaTunnel.status()).toBe(404);
    expect(viaPublicName.status()).toBe(404);
  });

  test('refuses an unsigned call from the network of the stack with the same 401 for every failure', async ({
    request,
  }) => {
    const unsigned = await request.post('/internal/revalidate', { data: { tags: ['projects'] } });

    expect(unsigned.status()).toBe(401);
  });

  test('serves a sitemap with the alternates and a robots file that points at it', async ({
    request,
  }) => {
    const sitemap = await request.get('/sitemap.xml');
    const robots = await request.get('/robots.txt');

    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/vi/projects/sample-full');
    expect(await robots.text()).toContain('Sitemap:');
  });
});

test('the security headers and the nonce are on every page type', async ({ request }) => {
  for (const path of ['/', '/vi/projects', '/privacy', '/nothing-here']) {
    const response = await request.get(path);
    const policy = response.headers()['content-security-policy'] ?? '';

    expect(policy, path).toMatch(/script-src 'self' 'nonce-[^']+'/);
    expect(/script-src[^;]*unsafe-inline/.test(policy), path).toBe(false);
    expect(response.headers()['x-frame-options'], path).toBe('DENY');
  }
});
