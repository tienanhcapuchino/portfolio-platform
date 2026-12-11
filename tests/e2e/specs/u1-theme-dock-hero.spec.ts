import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow } from '../support/page-checks';

// Unit u1-theme-dock-hero: the dock, its auto-hide, the footer under it, the hero with long names,
// the `.reveal` entrance and the reference screenshots. The e2e stack has FEATURE_CONTACT on and
// leaves FEATURE_BLOG at its default; the checks below hold for whichever entries the dock has.

const dockOf = (page: Page) => page.getByTestId('site-header');

/**
 * Adds a block to the end of `main` (test only). While the page is still being hydrated, React can
 * render it again and drop a node that a test added, so the block is added again until it has stayed
 * for a moment.
 */
async function addToMain(page: Page, id: string, html: string): Promise<void> {
  await expect
    .poll(
      async () => {
        await page.evaluate(
          ({ id: wanted, html: markup }) => {
            if (!document.getElementById(wanted)) {
              document.querySelector('main')?.insertAdjacentHTML('beforeend', markup);
            }
          },
          { id, html },
        );
        await page.waitForTimeout(500);
        return page.evaluate((wanted) => document.getElementById(wanted) !== null, id);
      },
      { timeout: 15_000 },
    )
    .toBe(true);
}

/** Makes the page tall enough to scroll, whatever the sample data holds (test only). */
async function makeScrollable(page: Page): Promise<void> {
  await addToMain(page, 'test-spacer', '<div id="test-spacer" style="height:3000px"></div>');
}

test.describe('the dock at 360 px (FR3.1, NFR2)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['/', '/vi']) {
    test(`${path}: is no wider than the screen minus 32 px and every entry is at least 44 px`, async ({
      page,
    }) => {
      await page.goto(path);
      const dock = dockOf(page);

      await expect(dock).toBeVisible();
      const box = await dock.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeLessThanOrEqual(360 - 32 + 0.5);
      expect(box!.x).toBeGreaterThanOrEqual(16 - 0.5);
      expect(box!.x + box!.width).toBeLessThanOrEqual(360 - 16 + 0.5);

      const entries = dock.locator('a, button');
      const count = await entries.count();
      expect(count).toBeGreaterThanOrEqual(5);
      for (let index = 0; index < count; index += 1) {
        const entry = await entries.nth(index).boundingBox();
        expect(entry!.width, `entry ${index} width`).toBeGreaterThanOrEqual(43.5);
        expect(entry!.height, `entry ${index} height`).toBeGreaterThanOrEqual(43.5);
        // Nothing sticks out of the dock.
        expect(entry!.x).toBeGreaterThanOrEqual(box!.x - 0.5);
        expect(entry!.x + entry!.width).toBeLessThanOrEqual(box!.x + box!.width + 0.5);
      }
    });
  }

  test('has one labelled navigation and never a Blog entry', async ({ page }) => {
    await page.goto('/');

    await expect(dockOf(page).getByRole('navigation')).toHaveCount(1);
    await expect(dockOf(page).getByRole('navigation')).toHaveAttribute('aria-label', /.+/);
    await expect(page.getByTestId('nav-blog')).toHaveCount(0);
  });

  test('keeps the last link of the footer above the dock at the end of the page', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const link = page.getByTestId('footer-privacy');

    await expect(link).toBeVisible();
    const linkBox = await link.boundingBox();
    const dockBox = await dockOf(page).boundingBox();
    expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(dockBox!.y + 0.5);
    // The point in the middle of the link is the link, not the dock over it.
    const covered = await link.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return top !== null && !element.contains(top);
    });
    expect(covered).toBe(false);

    await link.click();
    await expect(page).toHaveURL(/\/privacy$/);
  });
});

test.describe('the dock hides on the way down and shows on the way up (FR5.2)', () => {
  test.use({ viewport: { width: 375, height: 700 }, reducedMotion: 'no-preference' });

  test('hides while scrolling down and returns while scrolling up', async ({ page }) => {
    await page.goto('/');
    await makeScrollable(page);
    const dock = dockOf(page);
    await expect(dock).toBeVisible();

    await page.mouse.move(100, 100);
    await page.mouse.wheel(0, 600);
    await expect(dock).toHaveAttribute('data-hidden', '');
    await expect(dock).toHaveAttribute('inert', '');
    await expect(dock).toBeHidden();

    await page.mouse.wheel(0, -200);
    await expect(dock).not.toHaveAttribute('data-hidden', '');
    await expect(dock).not.toHaveAttribute('inert', '');
    await expect(dock).toBeVisible();
  });

  test('shows the dock again when the focus moves onto the footer', async ({ page }) => {
    await page.goto('/');
    await makeScrollable(page);
    await page.mouse.move(100, 100);
    await page.mouse.wheel(0, 600);
    await expect(dockOf(page)).toHaveAttribute('data-hidden', '');

    await page.getByTestId('footer-privacy').focus();

    await expect(dockOf(page)).not.toHaveAttribute('data-hidden', '');
    await expect(dockOf(page)).toBeVisible();
  });

  test('does not take Tab while hidden', async ({ page }) => {
    await page.goto('/');
    await makeScrollable(page);
    await page.mouse.move(100, 100);
    await page.mouse.wheel(0, 600);
    await expect(dockOf(page)).toHaveAttribute('data-hidden', '');

    const focusable = await dockOf(page).evaluate((dock) => {
      dock.querySelector<HTMLElement>('a')?.focus();
      return dock.contains(document.activeElement);
    });

    expect(focusable).toBe(false);
  });
});

test.describe('the dock with reduced motion (FR5.2)', () => {
  test.use({ viewport: { width: 375, height: 700 }, reducedMotion: 'reduce' });

  test('is never hidden by scrolling', async ({ page }) => {
    await page.goto('/');
    await makeScrollable(page);
    await page.mouse.move(100, 100);

    await page.mouse.wheel(0, 800);
    await page.waitForFunction(() => window.scrollY > 600);

    await expect(dockOf(page)).not.toHaveAttribute('data-hidden', '');
    await expect(dockOf(page)).toBeVisible();
  });
});

test.describe('long names do not make the page scroll sideways (FR6.2)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['/', '/vi']) {
    test(`${path}: a name of 80 letters with marks breaks into lines`, async ({ page }) => {
      await page.goto(path);
      const name = 'Nguyễn Thị Phương Thảo Trần Hoàng Anh Tiến Đặng Quốc Việt Ƣớc Ngưỡng Đỗ'.padEnd(
        80,
        'ế',
      );
      expect(name.length).toBeGreaterThanOrEqual(80);

      // One long word, without a place to break, is the worst case.
      const word = name.replaceAll(' ', '');
      const heading = page.getByRole('heading', { level: 1 });
      // The text is set again until it has stayed (React can render the page again just after load).
      await expect
        .poll(
          async () => {
            await heading.evaluate((element, text) => {
              element.textContent = text;
            }, word);
            await page.waitForTimeout(500);
            return heading.textContent();
          },
          { timeout: 15_000 },
        )
        .toBe(word);

      await expectNoHorizontalOverflow(page);
    });
  }
});

test.describe('the .reveal entrance (FR5.1)', () => {
  test.use({ viewport: { width: 360, height: 700 }, reducedMotion: 'no-preference' });

  test('a block twice as tall as the screen ends fully visible once its start is in view', async ({
    page,
  }) => {
    await page.goto('/');
    const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
    test.skip(
      !supported,
      'this browser has no scroll driven animations: the content is shown at once',
    );
    await addToMain(
      page,
      'reveal-test',
      '<section id="reveal-test" class="reveal" style="height:200vh">A tall block</section>',
    );
    const block = page.locator('#reveal-test');

    await block.evaluate((element) => element.scrollIntoView({ block: 'start' }));

    await expect
      .poll(() => block.evaluate((element) => getComputedStyle(element).opacity))
      .toBe('1');
    await expect
      .poll(() => block.evaluate((element) => getComputedStyle(element).filter))
      .toMatch(/^(none|blur\(0px\))$/);
  });

  test('is shown at once with reduced motion', async ({ browser }) => {
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 360, height: 700 },
    });
    const page = await context.newPage();
    await page.goto('/');
    await addToMain(
      page,
      'reveal-test',
      '<section id="reveal-test" class="reveal" style="margin-top:4000px">Far below</section>',
    );

    const opacity = await page
      .locator('#reveal-test')
      .evaluate((element) => getComputedStyle(element).opacity);

    expect(opacity).toBe('1');
    await context.close();
  });
});

// Reference screenshots of the home page. They run with reduced motion so every block is fully
// visible. The first run on a new stack writes them (`--update-snapshots`); later runs compare.
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`screenshots, ${colorScheme}`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });

    for (const width of [360, 768, 1280]) {
      for (const [name, path] of [
        ['en', '/'],
        ['vi', '/vi'],
      ] as const) {
        test(`home ${name} at ${width} px`, async ({ page }) => {
          await page.setViewportSize({ width, height: 800 });
          await page.goto(path);
          await expect(page.getByTestId('hero')).toBeVisible();
          await page.evaluate(() => document.fonts.ready);

          await expect(page).toHaveScreenshot(`home-${name}-${colorScheme}-${width}.png`, {
            animations: 'disabled',
            maxDiffPixelRatio: 0.01,
          });
        });
      }
    }
  });
}
