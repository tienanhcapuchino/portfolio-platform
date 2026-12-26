import { expect, test, type Page } from '@playwright/test';

// U15: pages of the site open without loading the document again. What only a new document used to start or reset must work
// all the same: the simulation, the tool board, the colour mode, the language of the document and the place on the page.

/** Marks the document; the mark is gone as soon as a page is loaded again. */
const mark = (page: Page) =>
  page.evaluate(() => {
    (window as unknown as { kept?: boolean }).kept = true;
  });
const kept = (page: Page) =>
  page.evaluate(() => (window as unknown as { kept?: boolean }).kept === true);

test('the menu, a project, the breadcrumb and the mark change the page and keep the document and the dark mode', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.getByTestId('theme-toggle').first().click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await mark(page);

  await page.getByTestId('nav-projects').click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByTestId('nav-projects')).toHaveAttribute('aria-current', 'page');

  await page.locator('main a[href="/projects/sample-full"]').first().click();
  await expect(page).toHaveURL(/\/projects\/sample-full$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

  await page.getByTestId('nav-home').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('hero')).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL(/\/projects\/sample-full$/);
  await page.getByTestId('brand').click();
  await expect(page.getByTestId('hero')).toBeVisible();

  expect(await kept(page)).toBe(true);
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  expect(errors).toEqual([]);
});

test('the simulation and the tool board work on a page that was reached by a link', async ({
  page,
}) => {
  await page.goto('/projects');
  await mark(page);
  await page.locator('main a[href="/projects/sample-full"]').first().click();
  // The log is written by the script alone, so a line in it says that the simulation has started. It is kept
  // behind its summary until it is asked for (V17.3).
  await expect(page.locator('#log li').first()).toBeAttached();
  const words = page.locator('#flow-h');
  const first = await words.textContent();
  await page.locator('#flow-next').click();
  await expect(words).not.toHaveText(first ?? '');

  await page.getByTestId('brand').click();
  await expect(page.locator('.w-svg .tl.out')).toHaveCount(1);
  await page.locator('#w-borrow').click();
  await expect(page.locator('.w-svg .tl.out')).toHaveCount(2);
  await expect(page.locator('#w-cap')).toContainText('28 of 30');
  expect(await kept(page)).toBe(true);
});

test('the language switch keeps the document and the place on the page, and says the language', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await page.goto('/projects');
  await mark(page);
  await page.evaluate(() => scrollTo({ top: 240, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(240);

  await page.getByTestId('language-switch').click();
  await expect(page).toHaveURL(/\/vi\/projects$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  await expect(page).toHaveTitle(/^Dự án · /);
  expect(await page.evaluate(() => scrollY)).toBe(240);

  await page.getByTestId('language-switch').click();
  await expect(page).toHaveURL(/[^i]\/projects$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => scrollY)).toBe(240);
  expect(await kept(page)).toBe(true);
});

for (const [path, title] of [
  ['/no-such-page', /^Not found · /],
  ['/vi/no-such-page', /^Không tìm thấy · /],
  ['/projects/no-such-project', /^Not found · /],
] as const) {
  test(`${path} answers 404 and says so in the tab`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    // The browser draws this page; the title must still be right after that.
    await expect(page.getByTestId('not-found')).toBeVisible();
    await expect(page).toHaveTitle(title);
  });
}

test('a page that is not found never shows light to a visitor who chose dark', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'dark');
    const painted: string[] = [];
    (window as unknown as { painted: string[] }).painted = painted;
    const look = () => {
      if (document.querySelector('[data-testid="not-found"]')) {
        painted.push(getComputedStyle(document.body).backgroundColor);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto('/no-such-page');
  await expect(page.getByTestId('not-found')).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  const painted = await page.evaluate(() => (window as unknown as { painted: string[] }).painted);
  expect(painted.length).toBeGreaterThan(0);
  expect(new Set(painted)).toEqual(new Set(['rgb(27, 30, 33)']));
});
