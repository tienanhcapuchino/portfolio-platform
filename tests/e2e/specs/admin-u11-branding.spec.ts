import { expect, test, type Page } from '@playwright/test';
import { adminAccount, adminUrl } from '../support/admin-account';
import { readState, signInWithApp } from '../support/admin-two-factor';
import { decodeBase32, totpForStep } from '../support/totp';
import {
  defaultBranding,
  deleteImagesByPrefix,
  mediaId,
  restoreDefaultBranding,
  saveBranding,
  uploadImage,
  type PublicBrandingBody,
} from '../support/branding';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';
import { ownerYear } from '../support/owner-year';
import { colourOf, solidPng } from '../support/png';

// u11-site-branding, admin: the screen A7 (appearance settings). The owner sets a logo, a favicon, the themes, the site
// name and the copyright, sees them in the preview before saving, takes one group back to its defaults, and meets the
// conflict box when a second tab saved first. A text with markup or a made up placeholder is shown as written or refused,
// an image that the settings use cannot be deleted, and the screen works with the keyboard. Every test puts the settings
// back to the defaults and deletes its own images at the end, since the database is kept between runs and the public
// specs expect the unconfigured look. Runs in the chain of the admin specs (one sign in uses one code), after the u6
// specs and after the public specs ('chromium', whose reference screenshots would differ while a theme is set).
test.describe.configure({ mode: 'serial' });
test.setTimeout(240_000);

const WEB_URL = process.env.WEB_URL ?? 'http://portfolio-web:3000';
const stamp = Date.now();
const prefix = `e2e-brand-${stamp}`;
const year = ownerYear();

const logoName = `${prefix}-logo.png`;
const faviconName = `${prefix}-favicon.png`;
const wideName = `${prefix}-wide.png`;
const smallName = `${prefix}-small.png`;

async function openBranding(page: Page): Promise<void> {
  await page.getByTestId('sidebar-branding').click();
  await expect(page.getByTestId('branding-page')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: 'Appearance settings' })).toBeVisible();
}

/** Opens the picker of one slot and chooses the image of the library with this file name. */
async function pickImage(page: Page, slot: string, fileName: string): Promise<void> {
  await page.getByTestId(slot).click();
  await expect(page.getByTestId('picker-dialog')).toBeVisible();
  await page.getByTestId('picker-item').filter({ hasText: fileName }).click();
}

async function publicLook(page: Page): Promise<PublicBrandingBody> {
  const response = await page.request.get(`${WEB_URL}/api/public/branding?lang=en`);
  expect(response.status()).toBe(200);
  return (await response.json()) as PublicBrandingBody;
}

const card = (page: Page, name: string) => page.getByTestId('media-card').filter({ hasText: name });

/** Delete of an image that is used: the library does not ask, it lists the places that use it at once. */
async function tryDelete(page: Page, name: string): Promise<void> {
  await card(page, name).getByTestId('media-card-menu').click();
  await page.getByTestId('media-action-delete').click();
}

test('set a logo, a favicon, themes, a name and a copyright; preview; take a group back; save', async ({
  page,
  browser,
}) => {
  const violations = await watchPolicyViolations(page);
  const admin = page.context().request;
  let signedIn = false;
  const siteName = `E2E Site ${stamp}`;
  const copyright = '© {year} {name} · E2E';
  const rendered = `© ${year} ${siteName} · E2E`;
  await page.setViewportSize({ width: 1280, height: 800 });

  try {
    await signInWithApp(page);
    signedIn = true;

    // The logo goes into the library through the media page; the other images through the same endpoint.
    await page.getByTestId('sidebar-media').click();
    await expect(page.getByTestId('media-page')).toBeVisible();
    await page.getByTestId('media-file-input').setInputFiles({
      name: logoName,
      mimeType: 'image/png',
      buffer: solidPng(160, 48, colourOf(stamp, 1)),
    });
    await expect(
      page.getByTestId('media-queue-item').filter({ hasText: logoName }),
    ).toHaveAttribute('data-status', 'done');
    await uploadImage(admin, faviconName, solidPng(256, 256, colourOf(stamp, 2)));
    await uploadImage(admin, wideName, solidPng(300, 200, colourOf(stamp, 3)));
    await uploadImage(admin, smallName, solidPng(255, 255, colourOf(stamp, 4)));

    await openBranding(page);
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'clean');
    await expectNoSeriousAccessibilityViolations(page);

    // A dark version without a light one is refused on the spot, and Save puts the focus on it.
    await pickImage(page, 'branding-field-sharedLogo-dark', logoName);
    await expect(page.getByTestId('picker-dialog')).toHaveCount(0);
    await expect(page.getByTestId('branding-field-sharedLogo-dark-error')).toContainText(
      'Add the light version before the dark one.',
    );
    await expect(page.getByTestId('branding-group-logo-flag')).toBeVisible();
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'invalid');
    await expect(page.getByTestId('branding-field-sharedLogo-dark')).toBeFocused();
    await page.getByTestId('branding-field-sharedLogo-dark-remove').click();
    await expect(page.getByTestId('branding-field-sharedLogo-dark-error')).toHaveCount(0);

    // The logo, then a favicon: a picture that is not square, or under 256 px, stays in the picker with the reason.
    await pickImage(page, 'branding-field-sharedLogo-light', logoName);
    await expect(page.getByTestId('branding-field-sharedLogo-light-thumb')).toBeVisible();
    await page.getByTestId('branding-field-favicon').click();
    const picker = page.getByTestId('picker-dialog');
    await picker.getByTestId('picker-item').filter({ hasText: wideName }).click();
    await expect(page.getByTestId('picker-refusal')).toContainText('must be square');
    await expect(picker).toBeVisible();
    await picker.getByTestId('picker-item').filter({ hasText: smallName }).click();
    await expect(page.getByTestId('picker-refusal')).toContainText('255 × 255');
    await expect(picker).toBeVisible();
    await picker.getByTestId('picker-item').filter({ hasText: faviconName }).click();
    await expect(picker).toHaveCount(0);
    await expect(page.getByTestId('branding-field-favicon-thumb')).toBeVisible();

    // The themes of the two sites are chosen apart; the chosen card says "Selected" in words.
    await page.getByTestId('branding-theme-public-blueprint').check();
    await expect(page.getByTestId('branding-theme-public-blueprint-state')).toHaveText('Selected');
    await page.getByTestId('branding-theme-admin-verdigris').check();
    await expect(page.getByTestId('branding-theme-admin-verdigris-state')).toHaveText('Selected');

    await page.getByTestId('branding-site-name').fill(siteName);
    await page.getByTestId('branding-copyright').fill(copyright);
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'dirty');

    // The preview follows the values at once, in both modes, and changes nothing that is saved or the admin itself.
    await expect(page.getByTestId('preview-public-name')).toHaveText(siteName);
    await expect(page.getByTestId('preview-public-copyright')).toHaveText(rendered);
    await expect(page.getByTestId('branding-preview-public')).toHaveAttribute(
      'style',
      /--pf-background/,
    );
    await page.getByTestId('branding-preview-dark').check();
    await expect(page.getByTestId('preview-public-copyright')).toHaveText(rendered);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'workshop');
    expect((await publicLook(page)).public.theme).toBe('workshop');
    await expectNoSeriousAccessibilityViolations(page);

    // Save: the sidebar and the colours of the admin change at once, the public site follows.
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'verdigris');
    await expect(page.getByTestId('sidebar-brand-logo')).toHaveAttribute('alt', siteName);
    await expect(page.getByTestId('sidebar-copyright')).toHaveText(rendered);
    await expectNoSeriousAccessibilityViolations(page);
    await expect
      .poll(async () => (await publicLook(page)).public.theme, { timeout: 10_000 })
      .toBe('blueprint');
    const saved = await publicLook(page);
    expect(saved.siteName).toBe(siteName);
    expect(saved.copyrightText).toBe(copyright);
    expect(saved.favicon?.width).toBe(256);
    expect(saved.admin.theme).toBe('verdigris');

    // The sign in page of a visitor without a session shows the saved look.
    const visitor = await browser.newContext();
    const login = await visitor.newPage();
    await login.goto(`${adminUrl}/`);
    await expect(login.getByTestId('login-brand-logo')).toHaveAttribute('alt', siteName);
    await expect(login.getByTestId('login-copyright')).toHaveText(rendered);
    await expect(login.locator('html')).toHaveAttribute('data-theme', 'verdigris');
    await visitor.close();

    // One group back to its defaults: the form changes, nothing is saved until Save.
    await page.getByTestId('branding-reset-theme').click();
    await expect(page.getByTestId('branding-reset-dialog')).toBeVisible();
    await expect(page.getByTestId('branding-reset-dialog')).toContainText(
      'Nothing is applied until you press Save.',
    );
    await expectNoSeriousAccessibilityViolations(page);
    await page.getByTestId('branding-reset-dialog-cancel').click();
    await expect(page.getByTestId('branding-theme-public-blueprint')).toBeChecked();
    await page.getByTestId('branding-reset-theme').click();
    await page.getByTestId('branding-reset-dialog-confirm').click();
    await expect(page.getByTestId('branding-reset-dialog')).toHaveCount(0);
    await expect(page.getByTestId('branding-theme-public-workshop')).toBeChecked();
    await expect(page.getByTestId('branding-theme-admin-workshop')).toBeChecked();
    await expect(page.getByTestId('branding-site-name')).toHaveValue(siteName);
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'dirty');
    expect((await publicLook(page)).public.theme).toBe('blueprint');

    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'workshop');
    await expect
      .poll(async () => (await publicLook(page)).public.theme, { timeout: 10_000 })
      .toBe('workshop');
    // The name and the copyright were not part of the group and are still there.
    expect((await publicLook(page)).siteName).toBe(siteName);

    expect(violations).toEqual([]);
  } finally {
    if (signedIn) {
      await restoreDefaultBranding(admin);
      await deleteImagesByPrefix(admin, prefix);
    }
  }
});

test('two tabs: the second Save meets the conflict box and has two ways on', async ({ page }) => {
  const admin = page.context().request;
  let signedIn = false;
  await page.setViewportSize({ width: 1280, height: 800 });

  try {
    await signInWithApp(page);
    signedIn = true;
    await openBranding(page);
    const second = await page.context().newPage();
    await second.setViewportSize({ width: 1280, height: 800 });
    await second.goto(`${adminUrl}/branding`);
    await expect(second.getByTestId('branding-page')).toBeVisible();

    // The first tab saves; the second still holds the older version.
    await page.getByTestId('branding-site-name').fill(`E2E first ${stamp}`);
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');

    await second.getByTestId('branding-copyright').fill('E2E second {name}');
    await second.getByTestId('branding-save').click();
    const dialog = second.getByTestId('branding-conflict-dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('The settings changed elsewhere');
    await expect(second.getByTestId('branding-conflict-warning')).toContainText('will be lost');
    // The focus starts on the way that loses nothing.
    await expect(second.getByTestId('branding-conflict-keep')).toBeFocused();
    await expectNoSeriousAccessibilityViolations(second);

    // Load the new version: the values of this tab are given up and the new ones are shown.
    await second.getByTestId('branding-conflict-load').click();
    await expect(dialog).toHaveCount(0);
    await expect(second.getByTestId('branding-site-name')).toHaveValue(`E2E first ${stamp}`);
    await expect(second.getByTestId('branding-copyright')).toHaveValue('');
    await expect(second.getByTestId('branding-status')).toHaveAttribute('data-state', 'clean');

    // Keep my values: the first tab saves again, the second keeps what it typed and its next Save wins.
    await second.getByTestId('branding-copyright').fill('E2E second {name}');
    await page.getByTestId('branding-site-name').fill(`E2E third ${stamp}`);
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');
    await second.getByTestId('branding-save').click();
    await expect(dialog).toBeVisible();
    await second.getByTestId('branding-conflict-keep').click();
    await expect(dialog).toHaveCount(0);
    await expect(second.getByTestId('branding-copyright')).toHaveValue('E2E second {name}');
    await second.getByTestId('branding-save').click();
    await expect(second.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');

    const winner = await publicLook(second);
    expect(winner.copyrightText).toBe('E2E second {name}');
    expect(winner.siteName).toBe(`E2E first ${stamp}`);
    await second.close();
  } finally {
    if (signedIn) {
      await restoreDefaultBranding(admin);
    }
  }
});

test('markup is shown as written, a made up placeholder is refused, and an image in use cannot be deleted', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  const admin = page.context().request;
  let signedIn = false;
  const attack = '<img src=x onerror="window.__pwned=1">';
  const bold = '<b>bold</b>';
  await page.setViewportSize({ width: 1280, height: 800 });

  try {
    await signInWithApp(page);
    signedIn = true;
    const logo = await uploadImage(admin, logoName, solidPng(160, 48, colourOf(stamp, 5)));
    const favicon = await uploadImage(admin, faviconName, solidPng(256, 256, colourOf(stamp, 6)));
    await saveBranding(admin, {
      ...defaultBranding,
      sharedLogo: { light: mediaId(logo), dark: null },
      favicon: mediaId(favicon),
    });

    await page.reload();
    await expect(page.getByTestId('admin-shell')).toBeVisible();
    await openBranding(page);

    // A placeholder that is not {year} or {name} is refused before anything is sent.
    let puts = 0;
    page.on('request', (sent) => {
      if (sent.method() === 'PUT' && sent.url().includes('/api/admin/branding')) {
        puts += 1;
      }
    });
    await page.getByTestId('branding-site-name').fill(attack);
    await page.getByTestId('branding-copyright').fill('© {year} {evil}');
    await expect(page.getByTestId('branding-copyright-error')).toContainText('{evil}');
    await expect(page.getByTestId('branding-group-text-flag')).toBeVisible();
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'invalid');
    await expect(page.getByTestId('branding-copyright')).toBeFocused();
    expect(puts).toBe(0);

    // A name over 120 characters is refused too, with the limit named.
    await page.getByTestId('branding-site-name').fill('x'.repeat(121));
    await expect(page.getByTestId('branding-site-name-error')).toContainText(
      'At most 120 characters.',
    );
    await page.getByTestId('branding-site-name').fill(attack);

    // Markup in a text that has no braces is a plain text: saved, and shown as written everywhere.
    await page.getByTestId('branding-copyright').fill(`© {year} {name} ${bold}`);
    await expect(page.getByTestId('branding-copyright-error')).toHaveCount(0);
    await expect(page.getByTestId('preview-public-copyright')).toHaveText(
      `© ${year} ${attack} ${bold}`,
    );
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');
    expect(puts).toBe(1);
    await expect(page.getByTestId('sidebar-copyright')).toHaveText(`© ${year} ${attack} ${bold}`);
    await expect(page.locator('[data-testid="sidebar-copyright"] :is(img, b)')).toHaveCount(0);
    await expect(page.getByTestId('sidebar-brand-logo')).toHaveAttribute('alt', attack);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBe(
      undefined,
    );

    // The public site shows it as text too, within 10 seconds, and nothing of it runs.
    const site = await page.context().newPage();
    await expect
      .poll(
        async () => {
          await site.goto(`${WEB_URL}/`);
          return site.getByTestId('footer-copyright').textContent();
        },
        { timeout: 10_000, intervals: [500, 1000, 2000] },
      )
      .toBe(`© ${year} ${attack} ${bold}`);
    await expect(site.locator('[data-testid="footer-copyright"] :is(img, b)')).toHaveCount(0);
    expect(await site.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBe(
      undefined,
    );
    await site.close();

    // An image that the settings use cannot be deleted: the box names the settings and the role.
    await page.getByTestId('sidebar-media').click();
    await expect(page.getByTestId('media-page')).toBeVisible();
    await tryDelete(page, logoName);
    const blocked = page.getByTestId('media-inuse-dialog');
    await expect(blocked).toBeVisible();
    await expect(blocked).toContainText('Appearance settings (Logo)');
    await expect(page.getByTestId('media-inuse-settings-hint')).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
    await page.keyboard.press('Escape');
    await expect(blocked).toHaveCount(0);
    await tryDelete(page, faviconName);
    await expect(blocked).toContainText('Appearance settings (Favicon)');
    await page.getByTestId('media-inuse-close').click();
    await expect(card(page, logoName)).toBeVisible();
    await expect(card(page, faviconName)).toBeVisible();

    // The API says the same, with the code the screen looks up.
    const refused = await admin.delete(`${adminUrl}/api/admin/media/${logo.id}`, {
      headers: { 'X-Portfolio-Admin': '1', Origin: adminUrl },
    });
    expect(refused.status()).toBe(409);
    expect(((await refused.json()) as { code?: string }).code).toBe('media_in_use');

    expect(violations).toEqual([]);
  } finally {
    if (signedIn) {
      await restoreDefaultBranding(admin);
      await deleteImagesByPrefix(admin, prefix);
    }
  }
});

test('keyboard: the picker, the theme cards and the own logo switch work without a mouse, and the screen is accessible', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInWithApp(page);

  // Into the screen through the sidebar link.
  await page.getByTestId('sidebar-branding').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('branding-page')).toBeVisible();

  // The picker opens with Enter, closes with Escape, and the focus goes back to the button.
  const choose = page.getByTestId('branding-field-sharedLogo-light');
  await choose.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('picker-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('picker-dialog')).toHaveCount(0);
  await expect(choose).toBeFocused();

  // The cards are a group of radio buttons: the arrow keys move the choice, and moving back is a clean form again.
  const workshop = page.getByTestId('branding-theme-public-workshop');
  await workshop.focus();
  await page.keyboard.press('ArrowRight');
  await expect(workshop).not.toBeChecked();
  await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'dirty');
  await page.keyboard.press('ArrowLeft');
  await expect(workshop).toBeChecked();
  await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'clean');

  // Space turns the own logo of the public site on and off.
  const own = page.getByTestId('branding-own-public');
  await own.focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('branding-field-publicLogo-light')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('branding-field-publicLogo-light')).toHaveCount(0);

  // Dark mode of the admin, and the dark preview.
  await page.getByTestId('theme-toggle').click();
  await page.getByTestId('branding-preview-dark').check();
  await expectNoSeriousAccessibilityViolations(page);

  // A narrow screen: the drawer reaches the screen, and nothing runs off the side.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByTestId('menu-button').click();
  await page.getByTestId('drawer').getByTestId('sidebar-branding').click();
  await expect(page.getByTestId('branding-page')).toBeVisible();
  await expectNoSeriousAccessibilityViolations(page);
  await expectNoHorizontalOverflow(page);
});

// NFR24.1: the screen on the narrowest supported width, 360 px.
test('360 px: no sideways scroll, every control is reached with the Tab key and stays inside the screen, and axe finds nothing serious', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await signInWithApp(page);
  await page.getByTestId('menu-button').click();
  await page.getByTestId('drawer').getByTestId('sidebar-branding').click();
  await expect(page.getByTestId('branding-page')).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal overflow at 360 px').toBeLessThanOrEqual(0);

  // The own logo switch shows one more control, so the walk below also meets it.
  await page.getByTestId('branding-own-public').check();

  // Walk with Tab from the top of the screen: each stop is a control the owner can see, inside the 360 px.
  await page.getByTestId('branding-page').click({ position: { x: 1, y: 1 } });
  const reached = new Set<string>();
  for (let step = 0; step < 90; step += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const box = element.getBoundingClientRect();
      return { id: element.getAttribute('data-testid'), left: box.left, right: box.right };
    });
    if (!stop) continue;
    if (stop.id) reached.add(stop.id);
    expect(stop.left, `${stop.id} starts left of the screen`).toBeGreaterThanOrEqual(-1);
    expect(stop.right, `${stop.id} runs over the right edge`).toBeLessThanOrEqual(361);
  }
  for (const id of [
    'branding-field-sharedLogo-light',
    'branding-own-public',
    'branding-theme-public-workshop',
    'branding-site-name',
    'branding-copyright',
    'branding-reset-text',
    'branding-save',
  ]) {
    expect(reached, `${id} is reached by the Tab key`).toContain(id);
  }

  await expectNoSeriousAccessibilityViolations(page);
});

// NFR22.15, NFR23.10, NFR23.14: after a save, a conflict and a refusal, the log of the api (Seq of the test stack) holds the
// facts of what happened and none of the secrets or of the words typed. The test reads Seq over the network of the stack;
// when Seq cannot be reached the test says so and stops, it does not pass.
const SEQ_URL = process.env.SEQ_URL ?? 'http://seq';

test('the log of the api holds the facts of a save, a conflict and a refusal and no secret and no typed text', async ({
  page,
}) => {
  const admin = page.context().request;
  const typedName = `LogProbeName${stamp}`;
  const typedCopyright = `LogProbeCopyright${stamp} {name}`;
  const started = new Date(Date.now() - 5_000).toISOString();
  let signedIn = false;

  try {
    await signInWithApp(page);
    signedIn = true;

    // A save from the screen, then a save with an old version (409) and a save with a made up theme (422), through the API.
    await openBranding(page);
    await page.getByTestId('branding-site-name').fill(typedName);
    await page.getByTestId('branding-copyright').fill(typedCopyright);
    await page.getByTestId('branding-save').click();
    await expect(page.getByTestId('branding-status')).toHaveAttribute('data-state', 'saved');

    const headers = { 'X-Portfolio-Admin': '1', Origin: adminUrl };
    const body = { ...defaultBranding, siteName: typedName };
    const stale = await admin.put(`${adminUrl}/api/admin/branding`, {
      headers: { ...headers, 'If-Match': '0' },
      data: body,
    });
    expect(stale.status()).toBe(409);
    const read = (await (
      await admin.get(`${adminUrl}/api/admin/branding`, { headers })
    ).json()) as {
      version: number;
    };
    const refused = await admin.put(`${adminUrl}/api/admin/branding`, {
      headers: { ...headers, 'If-Match': String(read.version) },
      data: { ...body, publicTheme: `bad-theme-${stamp}` },
    });
    expect(refused.status()).toBe(422);

    // Read the log. Seq takes the events in small batches, so wait for the three outcomes to show.
    const probe = await page.request.get(`${SEQ_URL}/api/events?count=1`).catch(() => null);
    test.skip(
      probe === null || !probe.ok(),
      `Seq cannot be read at ${SEQ_URL}: the log scan of NFR22.15 and NFR23.10 was not made`,
    );

    let text = '';
    await expect(async () => {
      const events = await page.request.get(
        `${SEQ_URL}/api/events?count=500&render=true&fromDateUtc=${encodeURIComponent(started)}`,
      );
      expect(events.status()).toBe(200);
      text = JSON.stringify(await events.json());
      expect(text).toContain('Branding save');
      expect(text).toContain('VersionConflict');
      expect(text).toContain('publicTheme:invalid_theme');
    }).toPass({ timeout: 30_000 });

    // The facts are there: the outcomes, the versions, the groups, the field and the code of the refusal.
    expect(text).toContain('VersionBefore');
    expect(text).toContain('DurationMs');

    // No secret, and no word typed.
    const state = readState();
    const code = totpForStep(decodeBase32(state.manualKey), state.lastStep);
    const cookies = await page.context().cookies();
    const secrets = [
      adminAccount.password,
      state.manualKey,
      ...state.recoveryCodes,
      ...cookies
        .filter((cookie) => /session|pending/i.test(cookie.name))
        .map((cookie) => cookie.value),
      typedName,
      typedCopyright,
      `bad-theme-${stamp}`,
    ];
    for (const secret of secrets) {
      expect(text, 'a secret or a typed text is in the log').not.toContain(secret);
    }
    expect(text).not.toMatch(new RegExp(`(?<![0-9a-fA-F])${code}(?![0-9a-fA-F])`));
  } finally {
    if (signedIn) {
      await restoreDefaultBranding(admin);
    }
  }
});
