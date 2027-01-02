import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { adminUrl } from '../support/admin-account';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u12-cv-studio, admin: the screen "CV layout". The owner sees the real PDF drawn by PDF.js under the policy of nginx,
// chooses a template, orders the sections, keeps a colour set, saves, publishes and restores. The database is kept
// between runs, so the test starts by putting both layouts back to the default and removing the colour sets of earlier
// runs, through the API: it starts from the same state however the last run ended. The public specs expect the CV of the
// default layout, so the test also publishes the default again and removes its colour set at the end. Runs after the other admin specs (they share one account, a sign in uses one code).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const WEB_URL = process.env.WEB_URL ?? 'http://portfolio-web:3000';
const setName = `E2E ${Date.now()}`;
// As in the app: the CSRF signal and the admin Origin; the session cookie is in the request context of the page.
const headers = { 'X-Portfolio-Admin': '1', Origin: adminUrl };

/** Saves and publishes the default (the classic preset) as the layout of both languages, whatever is stored. */
async function resetLayouts(request: APIRequestContext): Promise<void> {
  for (const lang of ['en', 'vi']) {
    const url = `${adminUrl}/api/admin/cv-layout/${lang}`;
    const read = await request.get(url, { headers });
    expect(read.status(), await read.text()).toBe(200);
    const state = (await read.json()) as {
      version: number;
      publishedVersion: number;
      presets: { template: string }[];
    };
    const saved = await request.put(url, {
      headers: { ...headers, 'If-Match': String(state.version) },
      data: state.presets.find((preset) => preset.template === 'classic'),
    });
    expect(saved.status(), await saved.text()).toBe(200);
    const { version } = (await saved.json()) as { version: number };
    const published = await request.post(`${url}/publish`, {
      headers: { ...headers, 'If-Match': String(version) },
      data: { publishedVersion: state.publishedVersion },
    });
    expect(published.status(), await published.text()).toBe(200);
  }
}

/** Removes the colour sets an earlier run left. */
async function deleteE2eColourSets(request: APIRequestContext): Promise<void> {
  const url = `${adminUrl}/api/admin/cv-palettes`;
  const list = await request.get(url, { headers });
  expect(list.status(), await list.text()).toBe(200);
  const { items } = (await list.json()) as {
    items: { id: string; name: string; version: number; builtin: boolean }[];
  };
  for (const item of items.filter((set) => !set.builtin && set.name.startsWith('E2E'))) {
    const removed = await request.delete(`${url}/${item.id}`, {
      headers: { ...headers, 'If-Match': String(item.version) },
    });
    expect(removed.status(), await removed.text()).toBe(204);
  }
}

async function publicPdf(page: Page): Promise<string> {
  const response = await page.request.get(`${WEB_URL}/api/public/cv.pdf?lang=en`);
  expect(response.status()).toBe(200);
  return (await response.body()).toString('latin1');
}

async function saveAndPublish(page: Page): Promise<void> {
  await page.getByTestId('cv-save').click();
  await expect(page.getByTestId('cv-status')).toHaveAttribute('data-state', 'saved');
  await page.getByTestId('cv-publish').click();
  await page.getByTestId('cv-publish-dialog-confirm').click();
  await expect(page.getByTestId('cv-status')).toHaveAttribute('data-state', 'published');
}

const pages = (page: Page) => page.getByTestId('cv-page-canvas');

/** True when the canvas has something else than white on it: PDF.js drew the page. */
const drawn = (page: Page) =>
  pages(page)
    .first()
    .evaluate((canvas: HTMLCanvasElement) => {
      const { width, height } = canvas;
      const data = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
      return data.some((value, index) => index % 4 !== 3 && value < 128);
    });

let violations: string[] = [];

test.beforeEach(async ({ page }) => {
  // Before the first page load: the listener of the policy is added to each page as it loads.
  violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInWithApp(page);
  await resetLayouts(page.request);
  await deleteE2eColourSets(page.request);
});

test('preview, order the sections, keep a colour set, publish and restore', async ({ page }) => {
  await page.getByTestId('sidebar-cv-studio').click();
  await expect(page.getByTestId('cv-form')).toBeVisible();

  await expect(pages(page).first()).toBeVisible({ timeout: 30_000 });
  await expect.poll(() => drawn(page)).toBe(true);
  await expect(page.getByTestId('cv-preview-failed')).toHaveCount(0);

  const before = await publicPdf(page);
  await page.getByTestId('cv-template-professional').check();
  await page.getByTestId('cv-section-up-skills').press('Enter');
  await expect(page.getByTestId('cv-section-up-skills')).toBeFocused();

  await page.getByTestId('cv-colour-heading').fill('#5B1F3A');
  await page.getByTestId('cv-palette-new').fill(setName);
  await page.getByTestId('cv-palette-add').click();
  await expect(page.getByRole('button', { name: setName })).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByTestId('cv-download').click();
  expect((await download).suggestedFilename()).toBe('cv-preview-en.pdf');

  await expectNoSeriousAccessibilityViolations(page);
  await saveAndPublish(page);
  expect(await publicPdf(page)).not.toBe(before);

  // One step back: the public PDF follows the layout before, the draft on the screen stays.
  await page.getByTestId('cv-restore').click();
  await page.getByTestId('cv-restore-dialog-confirm').click();
  await expect(page.getByTestId('cv-status')).toHaveAttribute('data-state', 'restored');
  await expect(page.getByTestId('cv-template-professional')).toBeChecked();

  // Back to the default for the next specs, and the set of this run goes.
  // The colours were chosen, so the screen asks before it changes the template: the radio turns after the answer.
  await page.getByTestId('cv-template-classic').click();
  await page.getByTestId('cv-template-dialog-reset').click();
  await expect(page.getByTestId('cv-template-classic')).toBeChecked();
  await page.getByTestId('cv-section-down-skills').press('Enter');
  await saveAndPublish(page);
  await page
    .getByRole('listitem')
    .filter({ hasText: setName })
    .getByRole('button', { name: 'Delete' })
    .click();
  await page.getByTestId('cv-delete-dialog-confirm').click();
  await expect(page.getByRole('button', { name: setName })).toHaveCount(0);

  await expectNoHorizontalOverflow(page);
  expect(violations).toEqual([]);
});
