import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow } from '../support/page-checks';

// Unit u1 (header and hero), as it is in the redesign v7 (U15): the fixed header, the tab bar of a small screen with the
// footer above it, the hero with long names and the `.reveal` entrance. The theme dock, its auto-hide and the reference
// screenshots of the old design are gone with it (the look is held by web-visual.spec.ts). The e2e stack has FEATURE_CONTACT
// on and leaves FEATURE_BLOG at its default; the checks below hold for whichever entries the bar has.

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

test.describe('the header and the tab bar at 360 px (FR3.1, NFR2)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['/', '/vi']) {
    test(`${path}: the tab bar spans the screen and every entry is at least 44 px`, async ({
      page,
    }) => {
      await page.goto(path);
      const bar = page.getByTestId('tab-bar');

      await expect(bar).toBeVisible();
      await expect(page.getByTestId('site-header')).toBeVisible();
      // The menu of the header is for wide screens: only one of the two is shown, never both.
      await expect(page.getByTestId('nav-projects')).toBeHidden();
      const box = await bar.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeLessThanOrEqual(0.5);
      expect(box!.width).toBeGreaterThanOrEqual(360 - 0.5);
      // It sits at the bottom edge of the screen.
      expect(box!.y + box!.height).toBeGreaterThanOrEqual(740 - 0.5);

      const entries = bar.locator('a');
      const count = await entries.count();
      expect(count).toBeGreaterThanOrEqual(3);
      for (let index = 0; index < count; index += 1) {
        const entry = await entries.nth(index).boundingBox();
        expect(entry!.width, `entry ${index} width`).toBeGreaterThanOrEqual(43.5);
        expect(entry!.height, `entry ${index} height`).toBeGreaterThanOrEqual(43.5);
        expect(entry!.x).toBeGreaterThanOrEqual(box!.x - 0.5);
        expect(entry!.x + entry!.width).toBeLessThanOrEqual(box!.x + box!.width + 0.5);
      }
      // The buttons of the header (language, colour mode) are 44 px as well.
      for (const id of ['language-switch', 'theme-toggle']) {
        const tool = await page.getByTestId(id).boundingBox();
        expect(tool!.width, `${id} width`).toBeGreaterThanOrEqual(43.5);
        expect(tool!.height, `${id} height`).toBeGreaterThanOrEqual(43.5);
      }
    });
  }

  test('has one labelled navigation in each place and never a Blog entry', async ({ page }) => {
    await page.goto('/');

    // The menu of the header is hidden on this width (so it is neither read out nor reached with Tab), the tab bar is the
    // one navigation; both carry a label.
    await expect(
      page.getByRole('navigation', { name: /.+/ }).filter({ has: page.getByTestId('tab-home') }),
    ).toHaveCount(1);
    await expect(page.getByTestId('site-header').locator('nav.main-nav')).toHaveAttribute(
      'aria-label',
      /.+/,
    );
    await expect(page.getByTestId('tab-bar')).toHaveAttribute('aria-label', /.+/);
    await expect(page.getByTestId('nav-blog')).toHaveCount(0);
    await expect(page.getByTestId('tab-blog')).toHaveCount(0);
  });

  test('keeps the last link of the footer above the tab bar at the end of the page', async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const link = page.getByTestId('footer-privacy');

    await expect(link).toBeVisible();
    const linkBox = await link.boundingBox();
    const barBox = await page.getByTestId('tab-bar').boundingBox();
    expect(linkBox!.y + linkBox!.height).toBeLessThanOrEqual(barBox!.y + 0.5);
    // The point in the middle of the link is the link, not the bar over it.
    const covered = await link.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return top !== null && !element.contains(top);
    });
    expect(covered).toBe(false);

    await link.click();
    await expect(page).toHaveURL(/\/privacy$/);
  });

  test('is fixed: it stays in view while the page scrolls', async ({ page }) => {
    await page.goto('/');
    const before = await page.getByTestId('tab-bar').boundingBox();

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    await expect(page.getByTestId('tab-bar')).toBeVisible();
    const after = await page.getByTestId('tab-bar').boundingBox();
    expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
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
