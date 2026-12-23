import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalOverflow } from '../support/page-checks';

// Unit u2-home-and-cards, as it is in the redesign v7 (U15): the blocks of the home page under the hero (proof band,
// selected work, also built, experience). The old metrics strip, featured cards and their reference screenshots are gone
// (the look is held by tests/e2e/parity). The seed data has no long strings, so the checks that need them write them into the rendered page (test
// only), the same way the u1 spec does for the long name. While the page is still being hydrated,
// React can render a node again and drop what a test changed, so each change is repeated until it
// has stayed for a moment.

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

test.describe('long strings at 360 px (FR6.2)', () => {
  test.use({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' });

  for (const path of ['/', '/vi']) {
    test(`${path}: a long name, title and label do not make the page scroll sideways`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page.getByTestId('selected-work')).toBeVisible();

      await untilStays(page, () =>
        page.evaluate((text) => {
          const targets = Array.from(
            document.querySelectorAll(
              [
                'h1',
                '[data-testid="hero-name"]',
                '[data-testid="proof-band"] .pf-l',
                '[data-testid="proof-band"] small',
                '[data-testid="work-case"] h3',
                '[data-testid="also-built"] .d-sys-t',
                '[data-testid="experience"] h3',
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
