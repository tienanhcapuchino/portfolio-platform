import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow } from '../support/page-checks';

// Unit u2-home-and-cards: the blocks of the home page under the hero and the project card. The seed
// data has no long strings, so the checks that need them write them into the rendered page (test
// only), the same way the u1 spec does for the long name. While the page is still being hydrated,
// React can render a node again and drop what a test changed, so each change is repeated until it
// has stayed for a moment.

/** 80 Vietnamese characters, with marks and without a space, to force the line to break anywhere. */
const LONG = 'Việt'.repeat(20);

async function untilStays(page: Page, change: () => Promise<boolean>): Promise<void> {
  await expect
    .poll(
      async () => {
        await change();
        await page.waitForTimeout(500);
        return change();
      },
      { timeout: 15_000 },
    )
    .toBe(true);
}

test.describe('thanh số liệu at 360 px (FR1.2)', () => {
  test.use({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });

  test('two cells sit on the same row', async ({ page }) => {
    await page.goto('/');
    const strip = page.getByTestId('metrics-strip');
    await expect(strip).toBeVisible();

    // The seed may hold fewer than two numbers: a second cell is added to the grid when it does.
    await untilStays(page, () =>
      page.evaluate(() => {
        const list = document.querySelector('[data-testid="metrics-strip"] dl');
        if (!list || !list.firstElementChild) {
          return false;
        }
        if (list.children.length < 2) {
          list.appendChild(list.firstElementChild.cloneNode(true));
        }
        return list.children.length >= 2;
      }),
    );

    const first = await strip.locator('dl > div').nth(0).boundingBox();
    const second = await strip.locator('dl > div').nth(1).boundingBox();
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(Math.abs(first!.y - second!.y)).toBeLessThanOrEqual(1);
    expect(second!.x).toBeGreaterThan(first!.x);
  });
});

test.describe('long strings at 360 px (FR6.2)', () => {
  test.use({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });

  for (const path of ['/', '/vi']) {
    test(`${path}: a long title, label and tag do not make the page scroll sideways`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.getByTestId('featured-projects')).toBeVisible();

      await untilStays(page, () =>
        page.evaluate((text) => {
          const targets = Array.from(
            document.querySelectorAll(
              [
                '[data-testid^="project-link-"]',
                '[data-testid="metrics-strip"] dt',
                '[data-testid="featured-projects"] .tags li',
              ].join(','),
            ),
          );
          for (const target of targets) {
            target.textContent = text;
          }
          return targets.length > 0 && targets.every((target) => target.textContent === text);
        }, LONG),
      );

      await expectNoHorizontalOverflow(page);
    });
  }
});

test.describe('the .reveal entrance of the blocks (FR5.1)', () => {
  test.use({ viewport: { width: 360, height: 700 }, reducedMotion: 'no-preference' });

  test('the featured projects become fully visible once scrolled to', async ({ page }) => {
    await page.goto('/');
    const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
    test.skip(
      !supported,
      'this browser has no scroll driven animations: the content is shown at once',
    );
    const block = page.getByTestId('featured-projects');

    await block.evaluate((element) => element.scrollIntoView({ block: 'start' }));

    await expect
      .poll(() => block.evaluate((element) => getComputedStyle(element).opacity))
      .toBe('1');
    // At the very end of the range Chrome reports the interpolated `blur(0px)` for `none`; both
    // are no blur. The cards inside do not carry their own `.reveal`, so nothing is blurred twice.
    await expect
      .poll(() => block.evaluate((element) => getComputedStyle(element).filter))
      .toMatch(/^(none|blur\(0px\))$/);
    await expect(block.locator('.reveal')).toHaveCount(0);
  });
});

// Reference screenshots of the blocks of this unit. They run with reduced motion so every block is
// fully visible. The first run on a new stack writes them (`--update-snapshots`); later runs compare.
const blocks = ['metrics-strip', 'production-system', 'featured-projects', 'experience', 'skills'];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`screenshots of the blocks, ${colorScheme}`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });

    for (const width of [360, 768, 1280]) {
      test(`blocks at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        await expect(page.getByTestId('hero')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);

        for (const id of blocks) {
          const block = page.getByTestId(id);
          if ((await block.count()) === 0) {
            continue;
          }
          await expect(block).toHaveScreenshot(`u2-${id}-${colorScheme}-${width}.png`, {
            animations: 'disabled',
            maxDiffPixelRatio: 0.01,
          });
        }
      });
    }
  });
}
