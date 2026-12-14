import { expect, test, type Page } from '@playwright/test';
import { signInWithApp } from '../support/admin-two-factor';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u6-admin-content: the profile, the experience list and the skill list of the admin. What is made here has a name of
// its own and is deleted again at the end, since the database is kept between runs. The profile is saved with the
// text it already has plus a marker that is taken away again. Runs in the chain of the admin specs (one sign in
// uses one code).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const stamp = Date.now();
const organization = `E2E Organization ${stamp}`;
const skillName = `E2E Skill ${stamp}`;

async function open(page: Page, item: string, marker: string): Promise<void> {
  await page.getByTestId(`sidebar-${item}`).click();
  await expect(page.getByTestId(marker)).toBeVisible();
}

test('profile: edit a link, save, and see the change survive a reload', async ({ page }) => {
  const violations = await watchPolicyViolations(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  await open(page, 'profile', 'profile-page');
  await expectNoSeriousAccessibilityViolations(page);

  const headline = page.getByTestId('profile-headline-input');
  await expect(headline).toBeVisible();
  const before = await headline.inputValue();
  await headline.fill(`${before} e2e${stamp}`);

  // A link with an address that is not http or https is refused before it is sent.
  await page.getByTestId('link-add').click();
  const link = page.getByTestId('link-row').last();
  await link.getByTestId('link-label').fill('E2E link');
  await link.getByTestId('link-url').fill('javascript:alert(1)');
  await page.getByTestId('profile-save').click();
  await expect(link.getByTestId('link-url-error')).toBeVisible();

  await link.getByTestId('link-remove').click();
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');

  await page.reload();
  await expect(page.getByTestId('profile-headline-input')).toHaveValue(`${before} e2e${stamp}`);

  // Put the text back.
  await page.getByTestId('profile-headline-input').fill(before);
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-state', 'saved');

  expect(violations).toEqual([]);
});

test('experience: create, reorder with the keyboard buttons, and delete', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);
  await open(page, 'experiences', 'experiences-page');

  await page.getByTestId('experience-new').click();
  const dialog = page.getByTestId('experience-dialog');
  await expect(dialog).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await dialog.getByTestId('experience-start').fill('2020-01');
  await dialog.getByTestId('experience-organization').fill(organization);
  await dialog.getByTestId('experience-role').fill('Engineer');
  await dialog.getByTestId('experience-tabs-vi').click();
  await dialog.getByTestId('experience-organization').fill(`${organization} (vi)`);
  await dialog.getByTestId('experience-role').fill('Kỹ sư');
  await dialog.getByTestId('experience-save').click();
  await expect(dialog).toHaveCount(0);

  const rows = page.getByTestId('experience-row');
  const mine = rows.filter({ hasText: organization });
  await expect(mine).toBeVisible();

  // Move it up with the button (a path that needs no mouse); the change is announced and kept after a reload.
  const indexOf = async () =>
    (await rows.allTextContents()).findIndex((text) => text.includes(organization));
  const start = await indexOf();
  if (start > 0) {
    await mine.getByTestId('experience-up').click();
    await expect(page.getByTestId('experience-announce')).not.toBeEmpty();
    await expect.poll(indexOf).toBe(start - 1);
    await page.reload();
    await expect(page.getByTestId('experiences-page')).toBeVisible();
    await expect.poll(indexOf).toBe(start - 1);
  }

  await mine.getByTestId('experience-delete').click();
  await page.getByTestId('experience-delete-dialog').getByRole('button').last().click();
  await expect(mine).toHaveCount(0);
});

test('skills: create, edit in both languages, and delete', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);
  await open(page, 'skills', 'skills-page');

  await page.getByTestId('skill-new').click();
  const dialog = page.getByTestId('skill-dialog');
  await expect(dialog).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await dialog.getByTestId('skill-name-input').fill(skillName);
  await dialog.getByTestId('skill-group-input').fill('E2E');
  await dialog.getByTestId('skill-tabs-vi').click();
  await dialog.getByTestId('skill-name-input').fill(`${skillName} (vi)`);
  await dialog.getByTestId('skill-group-input').fill('E2E vi');
  await dialog.getByTestId('skill-save').click();
  await expect(dialog).toHaveCount(0);

  const mine = page.getByTestId('skill-row').filter({ hasText: skillName });
  await expect(mine).toBeVisible();

  await mine.getByTestId('skill-edit').click();
  await expect(page.getByTestId('skill-name-input')).toHaveValue(skillName);
  await page.getByTestId('skill-cancel').click();

  await mine.getByTestId('skill-delete').click();
  await page.getByTestId('skill-delete-dialog').getByRole('button').last().click();
  await expect(mine).toHaveCount(0);
});

test('narrow screen: the three pages fit and have no serious accessibility problem', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInWithApp(page);

  for (const [item, marker] of [
    ['profile', 'profile-page'],
    ['experiences', 'experiences-page'],
    ['skills', 'skills-page'],
  ] as const) {
    // expectNoHorizontalOverflow walks the window up to 1280 px and leaves it there: go back to the phone width.
    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByTestId('menu-button').click();
    await page.getByTestId('drawer').getByTestId(`sidebar-${item}`).click();
    await expect(page.getByTestId(marker)).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
    await expectNoHorizontalOverflow(page);
  }
});
