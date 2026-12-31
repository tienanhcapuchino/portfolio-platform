import {
  expect,
  test,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test';
import { themeIds } from '../../../packages/design-tokens/src/tokens';
import { signInWithApp } from '../support/admin-two-factor';
import {
  defaultBranding,
  deleteImagesByPrefix,
  mediaId,
  restoreDefaultBranding,
  saveBranding,
  uploadImage,
  type BrandingBody,
  type PublicBrandingBody,
  type UploadedImage,
} from '../support/branding';
import { expectNoSeriousAccessibilityViolations } from '../support/page-checks';
import { colourOf, solidPng } from '../support/png';

// u11-site-branding, public site: the saved look reaches the visitor. The settings are saved through the admin API
// (one sign in in `beforeAll`, the session lives in a context of its own), then the public pages are read as a visitor.
// What is checked: the defaults of the unconfigured site, the new values within 10 seconds, the theme in the first HTML
// the server sends (so no page ever shows another theme first), the logo in its two modes with its real size, a layout
// that does not move when the logo arrives, and no serious accessibility problem in any theme and colour mode.
//
// Not covered here, on purpose: the settings API being unreachable. The public site reads it on the server (the browser
// never calls it), so a browser cannot block it, and the stack has no way to stop the api for one request without
// touching the other specs. That case (the default look, the profile name, the next request that finds the API again)
// is covered by the web unit tests of `lib/api/branding.ts` and by the unconfigured state read in the first test.
//
// It runs after every other spec (project `web-branding`): the saved look changes the colours of every public page, and
// the reference screenshots of the 'chromium' project would differ. It puts the defaults back and deletes its images.
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const WEB_URL = process.env.WEB_URL ?? 'http://portfolio-web:3000';
const stamp = Date.now();
const prefix = `e2e-web-brand-${stamp}`;
// The footer counts the year where the owner is (11b).
const year = Number(
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric' }).format(
    new Date(),
  ),
);
const siteName = `E2E Web ${stamp}`;
const copyright = '© {year} {name} · web e2e';
const rendered = `© ${year} ${siteName} · web e2e`;
/** The footer when no copyright is saved: the year, the name and a fixed sentence (11b). */
const defaultFooter = (name: string): string =>
  `data-testid="footer-copyright">© ${year} ${name}. Built, deployed and run by the owner.</p>`;

let context: BrowserContext;
let admin: APIRequestContext;
let light: UploadedImage;
let dark: UploadedImage;
let favicon: UploadedImage;

test.beforeAll(async ({ browser }) => {
  // A hook has its own 30 s, not the time set for the tests of the file, and the sign in can wait that long for
  // an app code the api has not seen.
  test.setTimeout(90_000);
  context = await browser.newContext();
  const page = await context.newPage();
  await signInWithApp(page);
  admin = context.request;
  await page.close();
  // A run that stopped half way may have left a look behind.
  await restoreDefaultBranding(admin);
  light = await uploadImage(admin, `${prefix}-light.png`, solidPng(160, 48, colourOf(stamp, 1)));
  dark = await uploadImage(admin, `${prefix}-dark.png`, solidPng(160, 48, colourOf(stamp, 2)));
  favicon = await uploadImage(
    admin,
    `${prefix}-favicon.png`,
    solidPng(256, 256, colourOf(stamp, 3)),
  );
});

test.afterAll(async () => {
  if (!admin) {
    return;
  }
  try {
    await restoreDefaultBranding(admin);
    await deleteImagesByPrefix(admin, prefix);
  } finally {
    await context.close();
  }
});

/** A look with a logo (two versions), a favicon, a theme, a name and a copyright. */
function look(overrides: Partial<BrandingBody> = {}): BrandingBody {
  return {
    ...defaultBranding,
    siteName,
    copyrightText: copyright,
    publicTheme: 'blueprint',
    sharedLogo: { light: mediaId(light), dark: mediaId(dark) },
    favicon: mediaId(favicon),
    ...overrides,
  };
}

async function publicRead(request: APIRequestContext): Promise<PublicBrandingBody> {
  const response = await request.get(`${WEB_URL}/api/public/branding?lang=en`);
  return (await response.json()) as PublicBrandingBody;
}

const htmlOf = async (request: APIRequestContext, path = '/'): Promise<string> =>
  (await request.get(`${WEB_URL}${path}`)).text();

/** Until the first HTML of the server matches (the public site follows a save in a few seconds, at most 10). */
async function untilHtml(request: APIRequestContext, pattern: RegExp, path = '/'): Promise<string> {
  await expect
    .poll(async () => pattern.test(await htmlOf(request, path)), {
      timeout: 10_000,
      intervals: [250, 500, 1000],
    })
    .toBe(true);
  return htmlOf(request, path);
}

/** Records every value `data-theme` of the root element has while the page is made, from the first moment (test only). */
async function watchTheme(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __themes: string[] }).__themes = seen;
    const record = () => {
      const value = document.documentElement?.getAttribute('data-theme');
      if (value && seen[seen.length - 1] !== value) {
        seen.push(value);
      }
    };
    new MutationObserver(record).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    record();
  });
}

test('the unconfigured site: the default look in the API and in the first HTML', async ({
  request,
}) => {
  const response = await request.get(`${WEB_URL}/api/public/branding?lang=en`);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(response.headers()['cache-control']).toContain('max-age=60');
  const body = (await response.json()) as PublicBrandingBody;
  // Only what the visitor may see: no version, no id of an image of the library.
  expect(Object.keys(body).sort()).toEqual([
    'admin',
    'closingText',
    'closingTitle',
    'copyrightText',
    'favicon',
    'logoDisplayMode',
    'public',
    'siteName',
  ]);
  expect(body.siteName.trim()).not.toBe('');
  expect(body.logoDisplayMode).toBe('besideName');
  expect(body.public).toEqual({ theme: 'workshop', logo: null });
  expect(body.admin).toEqual({ theme: 'workshop', logo: null });
  expect(body.favicon).toBeNull();
  // A language that is not known is English, never an error.
  expect(await (await request.get(`${WEB_URL}/api/public/branding?lang=xx`)).json()).toEqual(body);

  const html = await untilHtml(request, /<html[^>]*\sdata-theme="workshop"/);
  expect(html).not.toContain('data-testid="brand-logo"');
  expect(html).toContain(defaultFooter(body.siteName));
});

test('a new look shows within 10 seconds, with the theme in the first HTML and no other theme first', async ({
  request,
}) => {
  await saveBranding(admin, look());
  const saved = Date.now();

  const html = await untilHtml(request, /<html[^>]*\sdata-theme="blueprint"/);
  expect(Date.now() - saved).toBeLessThan(10_000);
  const body = await publicRead(request);
  expect(body.public.theme).toBe('blueprint');
  expect(body.siteName).toBe(siteName);
  expect(body.public.logo?.light.width).toBe(light.width);
  expect(body.public.logo?.light.height).toBe(light.height);
  // The favicon is the square image of the library, with its size.
  expect(body.favicon?.width).toBe(256);
  const faviconPath = body.favicon?.path ?? '';
  expect(faviconPath).not.toBe('');
  expect(html).toContain(faviconPath);
  expect(html).toContain('sizes="256x256"');

  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await watchTheme(page);
    await page.goto(`${WEB_URL}/`);
    await expect(page.getByTestId('footer-copyright')).toHaveText(rendered);

    // The root element never had another theme: the value came with the first HTML, and stayed.
    const themes = await page.evaluate(
      () => (window as unknown as { __themes: string[] }).__themes,
    );
    expect(themes).toEqual(['blueprint']);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'blueprint');
    await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute('href', faviconPath);

    // The logo is next to the name, with the real size of the image, and the dark version waits for the dark mode.
    const brand = page.getByTestId('brand');
    await expect(brand).toHaveAttribute('aria-label', new RegExp(siteName));
    const logo = brand.getByTestId('brand-logo');
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute('width', String(light.width));
    await expect(logo).toHaveAttribute('height', String(light.height));
    await expect(logo).toHaveAttribute('alt', '');
    await expect(brand.getByTestId('brand-logo-dark')).toBeHidden();
    await expect(brand).toContainText(siteName);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(brand.getByTestId('brand-logo-dark')).toBeVisible();
    await expect(logo).toBeHidden();
  } finally {
    await page.close();
  }

  // The other language reads the same look, with its own name rules.
  const vi = await untilHtml(request, /data-testid="footer-copyright"[^>]*>© \d{4} /, '/vi');
  expect(vi).toContain(siteName);
});

test('a logo that replaces the name carries the name as its text', async ({ request }) => {
  await saveBranding(admin, look({ logoDisplayMode: 'replacesName' }));
  await untilHtml(request, /class="brand brand--logo brand--replaced"/);

  const page = await context.newPage();
  try {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto(`${WEB_URL}/`);
    const brand = page.getByTestId('brand');
    await expect(brand.getByTestId('brand-logo')).toHaveAttribute('alt', siteName);
    await expect(brand.locator('.brand-name')).toHaveCount(0);
    await expect(brand).toHaveAttribute('aria-label', new RegExp(siteName));
    await expectNoSeriousAccessibilityViolations(page);
  } finally {
    await page.close();
  }
});

test('the logo does not move the page when it arrives', async ({ browser, request }) => {
  await saveBranding(admin, look());
  await untilHtml(request, /data-testid="brand-logo"/);

  // A context of its own: nothing is in its cache, so the delayed image really arrives late.
  const visitor = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  try {
    const page = await visitor.newPage();
    await page.route('**/api/public/media/**', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto(`${WEB_URL}/`, { waitUntil: 'domcontentloaded' });
    const logo = page.getByTestId('brand-logo');
    await logo.waitFor({ state: 'attached' });
    const dock = page.getByTestId('site-header');
    const logoBefore = await logo.boundingBox();
    const dockBefore = await dock.boundingBox();
    expect(await logo.evaluate((image) => (image as HTMLImageElement).complete)).toBe(false);

    await expect(logo).toHaveJSProperty('complete', true, { timeout: 15_000 });
    const logoAfter = await logo.boundingBox();
    const dockAfter = await dock.boundingBox();
    expect(logoBefore).not.toBeNull();
    // The box of the image is the same before and after (width and height in the markup give it its ratio).
    expect(logoAfter?.width).toBeCloseTo(logoBefore?.width ?? -1, 0);
    expect(logoAfter?.height).toBeCloseTo(logoBefore?.height ?? -1, 0);
    expect(dockAfter?.width).toBeCloseTo(dockBefore?.width ?? -1, 0);
    expect(dockAfter?.height).toBeCloseTo(dockBefore?.height ?? -1, 0);

    // The shift the browser itself counted for the whole page stays well under the "good" limit of 0.1.
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as unknown as {
              value: number;
              hadRecentInput: boolean;
            }[]) {
              if (!entry.hadRecentInput) {
                total += entry.value;
              }
            }
          });
          observer.observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => {
            observer.disconnect();
            resolve(total);
          }, 500);
        }),
    );
    expect(shift).toBeLessThan(0.1);
    // A logo that fails to load gives way to the name (BR22.4): not checked here, because an image that fails before
    // the page is hydrated may not report it; the web unit test of `DockNav` covers that behaviour.
  } finally {
    await visitor.close();
  }
});

test('every theme in light and dark mode has no serious accessibility problem, as the server sends it', async ({
  request,
}) => {
  test.setTimeout(480_000);
  const page = await context.newPage();
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const theme of themeIds) {
      await saveBranding(admin, look({ publicTheme: theme }));
      await untilHtml(request, new RegExp(`<html[^>]*\\sdata-theme="${theme}"`));
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.emulateMedia({ colorScheme });
        await page.goto(`${WEB_URL}/`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.getByTestId('hero')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expectNoSeriousAccessibilityViolations(page);
      }
    }
  } finally {
    await page.close();
  }
});

test('taking the look back to the defaults shows on the next request, within 10 seconds', async ({
  request,
}) => {
  await restoreDefaultBranding(admin);
  const html = await untilHtml(request, /<html[^>]*\sdata-theme="workshop"/);
  expect(html).not.toContain('data-testid="brand-logo"');
  const body = await publicRead(request);
  expect(body.public).toEqual({ theme: 'workshop', logo: null });
  expect(body.favicon).toBeNull();
  expect(body.siteName).not.toBe(siteName);
  expect(html).toContain(defaultFooter(body.siteName));
  expect(html).not.toContain(siteName);
});
