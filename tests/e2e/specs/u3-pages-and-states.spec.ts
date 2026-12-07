import { expect, test, type Page } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
} from '../support/page-checks';

// Unit u3-pages-and-states: the project list and its tag chips, the project page, the CV, the
// privacy page and the 404. The seed data has no long strings, so the checks that need them write
// them into the rendered page (test only), as the u2 spec does. React can render a node again while
// the page is hydrating and drop the change, so each change is repeated until it has stayed.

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

/** The address of the first project of the list, read from its card. */
async function firstProjectPath(page: Page, list = '/projects'): Promise<string> {
  await page.goto(list);
  const link = page.locator('[data-testid^="project-link-"]').first();
  await expect(link).toBeVisible();
  const href = await link.getAttribute('href');
  expect(href).not.toBeNull();
  return href!;
}

test.describe('tag chips (FR2.1)', () => {
  test('the chip chosen is marked and the way out appears', async ({ page }) => {
    await page.goto('/projects');
    const chip = page.locator('a[data-testid^="tag-"]:not([data-testid="tag-clear"])').first();
    await expect(chip).toBeVisible();
    await expect(page.getByTestId('tag-clear')).toHaveCount(0);

    await chip.click();

    await expect(page).toHaveURL(/\?tag=/);
    const selected = page.locator('a[aria-current="true"][data-active="true"]');
    await expect(selected).toHaveCount(1);
    await expect(page.getByTestId('tag-clear')).toBeVisible();
    const box = await page.getByTestId('tag-clear').boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
  });
});

test.describe('project page (FR2.2)', () => {
  test('the link back leads to the list, in both languages', async ({ page }) => {
    for (const [list, back] of [
      ['/projects', /\/projects$/],
      ['/vi/projects', /\/vi\/projects$/],
    ] as const) {
      await page.goto(await firstProjectPath(page, list));
      const link = page.getByTestId('project-back');
      await expect(link).toBeVisible();
      await link.click();
      await expect(page).toHaveURL(back);
      await expect(page.getByTestId('projects-page')).toBeVisible();
    }
  });
});

test.describe('long strings at 360 px (FR6.2)', () => {
  test.use({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });

  test('the list: a long title, card title and tag do not make the page scroll sideways', async ({
    page,
  }) => {
    await page.goto('/projects');
    await expect(page.locator('[data-testid^="project-card-"]').first()).toBeVisible();

    await untilStays(page, () =>
      page.evaluate((text) => {
        const targets = Array.from(
          document.querySelectorAll(
            'h1, [data-testid^="project-link-"], .tag-filter a, .project-card .tags li',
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

  test('the project page: a long title and tag do not make the page scroll sideways', async ({
    page,
  }) => {
    await page.goto(await firstProjectPath(page));
    await expect(page.getByTestId('project-page')).toBeVisible();

    await untilStays(page, () =>
      page.evaluate((text) => {
        const targets = Array.from(document.querySelectorAll('h1, .tags li'));
        for (const target of targets) {
          target.textContent = text;
        }
        return targets.length > 0 && targets.every((target) => target.textContent === text);
      }, LONG),
    );

    await expectNoHorizontalOverflow(page);
  });

  test('the CV: a long role and skill do not make the page scroll sideways', async ({ page }) => {
    await page.goto('/cv');
    await expect(page.getByTestId('cv-page')).toBeVisible();

    await untilStays(page, () =>
      page.evaluate((text) => {
        const targets = Array.from(document.querySelectorAll('h1, .timeline h3, .tags li'));
        for (const target of targets) {
          target.textContent = text;
        }
        return targets.length > 0 && targets.every((target) => target.textContent === text);
      }, LONG),
    );

    await expectNoHorizontalOverflow(page);
  });
});

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`accessibility of the pages, ${colorScheme}`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });

    for (const [name, path] of [
      ['list', '/projects'],
      ['CV', '/cv'],
      ['privacy', '/privacy'],
      ['404', '/nothing-here'],
    ] as const) {
      test(`${name} has no serious violation`, async ({ page }) => {
        await page.goto(path);
        await expect(page.locator('h1')).toBeVisible();
        await expectNoSeriousAccessibilityViolations(page);
      });
    }

    test('project page has no serious violation', async ({ page }) => {
      await page.goto(await firstProjectPath(page));
      await expect(page.getByTestId('project-page')).toBeVisible();
      await expectNoSeriousAccessibilityViolations(page);
    });
  });
}

// Reference screenshots of screens 2 to 6 (list, project, CV, privacy, 404). They run with reduced
// motion so every block is fully visible. The first run on a new stack writes them
// (`--update-snapshots`); later runs compare.
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`screenshots of the pages, ${colorScheme}`, () => {
    test.use({ colorScheme, reducedMotion: 'reduce' });

    for (const width of [360, 768, 1280]) {
      test(`pages at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        const shots: [string, string, string][] = [
          ['list', '/projects', 'projects-page'],
          ['project', await firstProjectPath(page), 'project-page'],
          ['cv', '/cv', 'cv-page'],
          ['privacy', '/privacy', 'privacy-page'],
          ['not-found', '/nothing-here', 'not-found'],
        ];

        for (const [name, path, testId] of shots) {
          await page.goto(path);
          const block = page.getByTestId(testId);
          await expect(block).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          await expect(block).toHaveScreenshot(`u3-${name}-${colorScheme}-${width}.png`, {
            animations: 'disabled',
            maxDiffPixelRatio: 0.01,
          });
        }
      });
    }
  });
}
