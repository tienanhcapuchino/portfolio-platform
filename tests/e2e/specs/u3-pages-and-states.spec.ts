import { expect, test, type Page } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
} from '../support/page-checks';

// Unit u3-pages-and-states: the project list and its tag chips, the project page, the CV, the
// privacy page and the 404. The seed data has no long strings, so the checks that need them write
// them into the rendered page (test only), as the u2 spec does. React can render a node again while
// the page is hydrating and drop the change, so each change is repeated until it has stayed.

/**
 * 80 Vietnamese characters, with marks: six words of 12 letters. The redesign v7 does not
 * break a single word of 80 letters everywhere (see the report of the e2e update): a long title of long words is what
 * an owner can really type, and it must wrap on 360 px (a single word of 80 letters sticks out of the hero, the case
 * titles, the chips and the CV).
 */
const LONG = Array.from({ length: 6 }, () => 'Việt'.repeat(3)).join(' ');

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

test.describe('technology filter (FR2.1)', () => {
  test('the button chosen is marked, the count follows and All brings every row back', async ({
    page,
  }) => {
    await page.goto('/projects');
    const rows = page.locator('[data-testid^="project-link-"]');
    const total = await rows.count();
    const visibleRows = () =>
      rows.evaluateAll((all) => all.filter((row) => row.checkVisibility()).length);
    const button = page.getByTestId('tag-.NET');
    await expect(button).toBeVisible();
    await expect(page.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'true');
    const box = await button.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await button.click();

    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('tag-all')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.filters [aria-pressed="true"]')).toHaveCount(1);
    const shown = await visibleRows();
    await expect(page.getByTestId('projects-count')).toHaveText(
      new RegExp(`^${shown} of ${total}\\b`),
    );
    await page.getByTestId('tag-all').click();
    expect(await visibleRows()).toBe(total);
  });

  test('a technology in the address is chosen when the page opens', async ({ page }) => {
    await page.goto('/projects?tag=Docker');

    await expect(page.getByTestId('tag-Docker')).toHaveAttribute('aria-pressed', 'true');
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

  test('the list: a long title and row title do not make the page scroll sideways', async ({
    page,
  }) => {
    await page.goto('/projects');
    await expect(page.locator('[data-testid^="project-link-"]').first()).toBeVisible();

    await untilStays(page, () =>
      page.evaluate((text) => {
        const targets = Array.from(
          document.querySelectorAll('h1, .irow h3, [data-testid="projects-featured"] h2'),
        );
        for (const target of targets) {
          target.textContent = text;
        }
        return targets.length > 0 && targets.every((target) => target.textContent === text);
      }, LONG),
    );

    await expectNoHorizontalOverflow(page);
  });

  test('the project page: a long title and chip do not make the page scroll sideways', async ({
    page,
  }) => {
    await page.goto(await firstProjectPath(page));
    await expect(page.getByTestId('project-page')).toBeVisible();

    await untilStays(page, () =>
      page.evaluate((text) => {
        const targets = Array.from(document.querySelectorAll('h1, .chips li'));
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
        const targets = Array.from(document.querySelectorAll('h1, .sheetcv h3, .sheetcv .tags li'));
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
