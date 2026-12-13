import { expect, test } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u6-admin-content, public site: a project that exists in one language only shows a notice (not a 404) in the other,
// a draft is not on the site, the policy page never answers 404, the report route of the Content Security Policy takes
// reports and nothing else gets through /internal, and every main page still loads under the policy without a violation.
// The sample data of `seed-sample` is the made up one of the test stack; `sample-vietnamese-only` is published in
// Vietnamese only. The three Markdown components are drawn by the page of a project that the admin spec publishes
// (admin-u6-projects.spec.ts) and by the shared samples of the unit tests.

const VIETNAMESE_ONLY = 'sample-vietnamese-only';

test('a project that has only Vietnamese shows a notice in English, with the way to the page that exists', async ({
  page,
  request,
}) => {
  const response = await page.goto(`/projects/${VIETNAMESE_ONLY}`);

  expect(response?.status()).toBe(200);
  await expect(page.getByTestId('language-notice')).toBeVisible();
  await expect(page.getByTestId('notice-other-language')).toHaveAttribute(
    'href',
    `/vi/projects/${VIETNAMESE_ONLY}`,
  );
  await expect(page.getByTestId('notice-list')).toHaveAttribute('href', '/projects');
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);

  // The page of the language that exists is the normal one.
  await page.getByTestId('notice-other-language').click();
  await expect(page.getByTestId('project-page')).toBeVisible();

  // A project that is not there at all is still a 404.
  expect((await request.get('/projects/no-such-project-e2e')).status()).toBe(404);
});

test('a draft is not on the site: it is not in the list, the sitemap or the API', async ({
  request,
}) => {
  const list = await request.get('/api/public/projects');
  expect(list.status()).toBe(200);
  const items = (await list.json()) as { slug: string; availableLanguages: string[] }[];
  for (const item of items) {
    expect(item.availableLanguages.length).toBeGreaterThan(0);
    expect(
      item.availableLanguages.every((language) => language === 'en' || language === 'vi'),
    ).toBe(true);
  }
  const only = items.find((item) => item.slug === VIETNAMESE_ONLY);
  expect(only?.availableLanguages).toEqual(['vi']);

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).not.toContain('e2e-content-');
});

test('the policy page answers 200 in both languages, with the text or the notice', async ({
  page,
}) => {
  for (const path of ['/privacy', '/vi/privacy']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(
      page.getByTestId('privacy-page').or(page.getByTestId('language-notice')),
    ).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
  }
});

test('the report route takes both kinds of report and nothing else', async ({ request }) => {
  const legacy = await request.post('/internal/csp-report', {
    headers: { 'content-type': 'application/csp-report' },
    data: JSON.stringify({
      'csp-report': {
        'document-uri': 'http://web:3000/',
        'effective-directive': 'img-src',
        'blocked-uri': 'https://blocked.example.test/x.png',
      },
    }),
  });
  expect(legacy.status()).toBe(204);

  const modern = await request.post('/internal/csp-report', {
    headers: { 'content-type': 'application/reports+json' },
    data: JSON.stringify([
      {
        type: 'csp-violation',
        body: { documentURL: 'http://web:3000/', effectiveDirective: 'script-src-elem' },
      },
    ]),
  });
  expect(modern.status()).toBe(204);

  expect(
    (
      await request.post('/internal/csp-report', {
        headers: { 'content-type': 'application/json' },
        data: '{}',
      })
    ).status(),
  ).toBe(415);
  expect(
    (
      await request.post('/internal/csp-report', {
        headers: { 'content-type': 'application/csp-report' },
        data: 'x'.repeat(9 * 1024),
      })
    ).status(),
  ).toBe(413);

  // Through the tunnel (the headers Cloudflare adds) every other path of /internal is still a 404.
  const walled = await request.post('/internal/revalidate', {
    headers: { 'cf-connecting-ip': '203.0.113.7', 'content-type': 'application/json' },
    data: '{}',
  });
  expect(walled.status()).toBe(404);
});

test('every main page loads under the policy, which names the report route, without a violation', async ({
  page,
  request,
}) => {
  const violations = await watchPolicyViolations(page);

  const policy = (await request.get('/')).headers()['content-security-policy'];
  expect(policy).toContain('report-uri /internal/csp-report');

  for (const path of ['/', '/vi', '/projects', '/vi/projects', '/cv', '/privacy', '/contact']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBeLessThan(500);
    await page.waitForLoadState('networkidle');
  }
  expect(violations).toEqual([]);
});
