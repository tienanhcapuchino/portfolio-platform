import { expect, test, type Page } from '@playwright/test';

// U15 (handoff 4.6): the command palette opens with Ctrl or Cmd and K, or from the header; it is a dialog with a combobox over a
// listbox; the arrows choose, Enter runs, Esc and a click outside close it, Tab holds the focus, and closing gives the focus back.

const dialog = (page: Page) => page.getByRole('dialog', { name: /command palette|bảng lệnh/i });
const search = (page: Page) => dialog(page).getByRole('combobox');
const options = (page: Page) => dialog(page).getByRole('option');

// The shortcut listens only after the page is hydrated, so the press is repeated until the dialog is there.
async function openByKey(page: Page) {
  await page.waitForLoadState('networkidle');
  await expect(async () => {
    if ((await dialog(page).count()) === 0) await page.keyboard.press('Control+k');
    await expect(dialog(page)).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(options(page).first()).toBeVisible();
}

test('Ctrl K opens the palette, puts the focus in the search box and Ctrl K again closes it', async ({
  page,
}) => {
  await page.goto('/projects');
  await expect(dialog(page)).toHaveCount(0);

  await openByKey(page);
  await expect(dialog(page)).toHaveAttribute('aria-modal', 'true');
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveAttribute('aria-expanded', 'true');

  await page.keyboard.press('Control+k');
  await expect(dialog(page)).toHaveCount(0);
});

test('Cmd K opens it as well', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(async () => {
    await page.keyboard.press('Meta+k');
    await expect(dialog(page)).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(dialog(page)).toBeVisible();
});

test('the header button opens it and Esc closes it and gives the focus back to the button', async ({
  page,
}) => {
  await page.goto('/cv');
  const button = page.getByTestId('palette-button');
  await button.focus();
  await button.press('Enter');
  await expect(dialog(page)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(button).toBeFocused();
});

test('typing filters the commands and the first one is chosen', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  const all = await options(page).count();
  expect(all).toBeGreaterThan(8);

  await search(page).fill('projects');
  const some = await options(page).count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);
  await expect(options(page).first()).toHaveAttribute('aria-selected', 'true');
  await expect(search(page)).toHaveAttribute('aria-activedescendant', /.+/);
});

test('a search with no answer says so, and does not break the arrows', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await search(page).fill('zzzzzz-no-such-command');
  await expect(options(page)).toHaveCount(0);
  await expect(dialog(page).getByRole('listbox')).toContainText(/\S/);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await expect(search(page)).toBeFocused();
});

test('the arrows move the choice, round the ends, and Enter goes to the page', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await search(page).fill('go to');

  const count = await options(page).count();
  expect(count).toBeGreaterThan(2);
  await page.keyboard.press('ArrowDown');
  await expect(options(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(options(page).nth(0)).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(options(page).nth(count - 1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(options(page).nth(0)).toHaveAttribute('aria-selected', 'true');

  await search(page).fill('go to projects');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/projects\/?$/);
  await expect(dialog(page)).toHaveCount(0);
});

test('a click on a command runs it', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await search(page).fill('go to cv');
  await options(page).first().click();
  await expect(page).toHaveURL(/\/cv\/?$/);
});

test('Tab keeps the focus in the search box', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await page.keyboard.press('Tab');
  await expect(search(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(search(page)).toBeFocused();
});

test('a click outside the box closes it', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await expect(dialog(page)).toBeVisible();
  await page.mouse.click(4, 4);
  await expect(dialog(page)).toHaveCount(0);
});

test('the commands to switch the language and the colour mode work', async ({ page }) => {
  await page.goto('/');
  await openByKey(page);
  await search(page).fill('day / night');
  await page.keyboard.press('Enter');
  const html = page.locator('html');
  await expect(html).toHaveClass(/\b(light|dark)\b/);

  await page.keyboard.press('Control+k');
  await search(page).fill('language');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/vi(\/|$)/);
});

test('in Vietnamese the labels are Vietnamese', async ({ page }) => {
  await page.goto('/vi');
  await openByKey(page);
  await expect(dialog(page)).toBeVisible();
  await expect(search(page)).toHaveAttribute('placeholder', /Đi tới/);
  await expect(options(page).first()).toContainText('Đi tới');
});

test('on a phone the palette fits the screen and the first commands can be reached', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/projects');
  await openByKey(page);
  const box = dialog(page).locator('.pal-box');
  await expect(box).toBeVisible();
  const frame = await box.boundingBox();
  expect(frame).not.toBeNull();
  expect(frame!.x).toBeGreaterThanOrEqual(0);
  expect(frame!.x + frame!.width).toBeLessThanOrEqual(390);
  await expect(options(page).first()).toBeInViewport();
});

test('the chosen command stays whole inside the list when the arrows go round', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 480 });
  await page.goto('/projects');
  await openByKey(page);
  const list = dialog(page).getByRole('listbox');
  const inside = () =>
    list.evaluate((box) => {
      const chosen = box.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
      const frame = box.getBoundingClientRect();
      return chosen.top >= frame.top - 1 && chosen.bottom <= frame.bottom + 1;
    });

  await page.keyboard.press('ArrowUp');
  await expect(options(page).last()).toHaveAttribute('aria-selected', 'true');
  expect(await inside()).toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(options(page).first()).toHaveAttribute('aria-selected', 'true');
  expect(await inside()).toBe(true);
  await expect(search(page)).toBeFocused();
});

// 11a: a long name wraps inside its option. The names are the two longest of the real content; the sample data of this stack has
// short ones, so they are written into options the page already drew: what is measured is the style of an option. That Enter
// opens those two projects is in the unit test of the palette.
const LONG_NAMES = [
  ['Learning management system for National Healthcare Group (Singapore)', 'Singapore'],
  ['Factory order integration server (ERP, MES, WMS)', 'WMS'],
] as const;

for (const path of ['/projects', '/vi/projects']) {
  for (const width of [320, 390, 768, 1440]) {
    test(`a long name of a project is whole in the palette, ${path} at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 720 });
      await page.goto(path);
      await openByKey(page);

      for (const [name, word] of LONG_NAMES) {
        const cut = await options(page).evaluateAll(
          (items, [text, key]) =>
            items.filter((item) => {
              item.textContent = `Open 06 · ${text}`;
              const range = document.createRange();
              const at = item.textContent.indexOf(key!);
              range.setStart(item.firstChild!, at);
              range.setEnd(item.firstChild!, at + key!.length);
              const found = range.getBoundingClientRect();
              const frame = item.getBoundingClientRect();
              return (
                item.scrollWidth > item.clientWidth ||
                found.right > frame.right + 1 ||
                found.bottom > frame.bottom + 1
              );
            }).length,
          [name, word] as const,
        );
        expect(cut, `options cut with "${word}"`).toBe(0);
      }

      // Taller options still stay whole in the list when the arrows go round.
      const inside = () =>
        dialog(page)
          .getByRole('listbox')
          .evaluate((box) => {
            const chosen = box.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
            const frame = box.getBoundingClientRect();
            return chosen.top >= frame.top - 1 && chosen.bottom <= frame.bottom + 1;
          });
      for (const key of ['ArrowUp', 'ArrowDown']) {
        await page.keyboard.press(key);
        await expect.poll(inside).toBe(true);
      }
    });
  }
}
