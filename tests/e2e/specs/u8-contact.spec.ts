import { expect, test, type Page } from '@playwright/test';
import {
  expectNoHorizontalOverflow,
  expectNoSeriousAccessibilityViolations,
  watchPolicyViolations,
} from '../support/page-checks';

// u3-contact-page: the public contact page. The stack has the feature on with the test keys of
// Cloudflare (the widget always passes, but it needs the network). Only one test really sends a
// message, so a run adds one message to the inbox of the admin.

const CONTACT_API = '**/api/public/contact';
const CLOUDFLARE = 'challenges.cloudflare.com';

const message = {
  name: 'E2E visitor',
  email: 'e2e-visitor@example.com',
  body: 'This is a made up message of the end to end test.',
};

const submitTop = (page: Page) =>
  page
    .getByTestId('contact-submit')
    .evaluate((element) => element.getBoundingClientRect().top + window.scrollY);

/** The widget puts its token in a hidden field of its own, inside the place kept for it. */
const token = (page: Page) =>
  page.getByTestId('contact-turnstile').locator('input[name="cf-turnstile-response"]');

async function fill(page: Page): Promise<void> {
  await page.getByTestId('contact-name').fill(message.name);
  await page.getByTestId('contact-email').fill(message.email);
  await page.getByTestId('contact-body').fill(message.body);
}

// The page of the prototype v7 does not move the focus by itself: the visitor puts it on the first field. The
// page is let to settle first, so the form is live when the focus lands (the same moment the old autofocus had).
async function open(page: Page, path = '/contact', settled?: () => void): Promise<void> {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  settled?.();
  await page.getByTestId('contact-name').focus();
  await expect(page.getByTestId('contact-name')).toBeFocused();
}

const storageKeys = (page: Page) => page.evaluate(() => Object.keys(localStorage).sort());

test('sends a message with the keyboard, with no cookie, storage or shift of its own', async ({
  page,
}) => {
  const violations = await watchPolicyViolations(page);
  const toCloudflare: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).hostname === CLOUDFLARE) toCloudflare.push(request.url());
  });
  await open(page, '/contact', () =>
    expect(toCloudflare, 'nothing asks Cloudflare before a field is entered').toEqual([]),
  );
  expect(await page.context().cookies()).toEqual([]);
  const stored = await storageKeys(page);
  const before = await submitTop(page);

  await page.keyboard.type(message.name);
  await page.keyboard.press('Tab');
  await page.keyboard.type(message.email);
  await page.keyboard.press('Tab');
  await page.keyboard.type(message.body);
  await expect(token(page)).toHaveValue(/.+/, { timeout: 60_000 });
  expect(toCloudflare.length).toBeGreaterThan(0);
  expect(Math.abs((await submitTop(page)) - before)).toBeLessThanOrEqual(1);

  // Enter in a field of one line sends the form.
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByTestId('contact-email')).toBeFocused();
  const answer = page.waitForResponse((response) => response.url().endsWith('/api/public/contact'));
  await page.keyboard.press('Enter');

  expect((await answer).status()).toBe(202);
  await expect(page.getByTestId('contact-toast-message')).toHaveText(
    'Thank you, your message has been sent.',
  );
  await expect(page.getByTestId('contact-name')).toHaveValue('');
  await expect(page.getByTestId('contact-body')).toHaveValue('');
  await expect(page.getByTestId('contact-name')).toBeFocused();
  await expect(page).toHaveURL(/\/contact$/);
  const cookies = await page.context().cookies();
  const ofCloudflare = (domain: string) => /(^|\.)cloudflare\.com$/.test(domain);
  expect(cookies.filter((cookie) => !ofCloudflare(cookie.domain))).toEqual([]);
  expect(await storageKeys(page)).toEqual(stored);
  expect(violations).toEqual([]);
});

test('shows the errors of the fields in Vietnamese and sends nothing', async ({ page }) => {
  let calls = 0;
  page.on('request', (request) => {
    if (request.url().endsWith('/api/public/contact')) calls += 1;
  });
  await open(page, '/vi/contact');

  await page.getByTestId('contact-email').fill('a@b');
  await page.getByTestId('contact-submit').click();

  await expect(page.getByTestId('contact-name-error')).toHaveText(/Vui lòng điền ô này\./);
  await expect(page.getByTestId('contact-email-error')).toHaveText(/Nhập địa chỉ email hợp lệ/);
  await expect(page.getByTestId('contact-name')).toBeFocused();
  await expect(page.getByTestId('contact-email')).toHaveValue('a@b');
  expect(calls).toBe(0);
});

for (const [name, status, headers, text] of [
  ['a fault of the service', 503, {}, 'Your message could not be sent. Please try again later.'],
  [
    'too many messages',
    429,
    { 'Retry-After': '1800' },
    'You have sent too many messages. Please try again in about 30 minutes.',
  ],
] as const) {
  test(`says so after ${name} and keeps the text`, async ({ page }) => {
    await page.route(CONTACT_API, (route) => route.fulfill({ status, headers, body: '' }));
    await open(page);
    await fill(page);
    await expect(token(page)).toHaveValue(/.+/, { timeout: 60_000 });

    await page.getByTestId('contact-submit').click();

    await expect(page.getByTestId('contact-toast-message')).toHaveText(text);
    await expect(page.getByTestId('contact-body')).toHaveValue(message.body);
    await page.getByTestId('contact-toast-close').press('Enter');
    await expect(page.getByTestId('contact-toast')).toHaveCount(0);
  });
}

test('says so when the verification cannot be loaded, and loads it on the next try', async ({
  page,
}) => {
  await page.route(`https://${CLOUDFLARE}/**`, (route) => route.abort());
  await open(page);
  await fill(page);
  await expect(page.getByTestId('contact-toast-message')).toHaveText(
    'The verification could not be loaded. Press “Send the slip” to try again.',
  );

  await page.unroute(`https://${CLOUDFLARE}/**`);
  // The press is held until the check is done, then sends the slip itself (V16.4). The answer is made up, so
  // this run adds no message to the inbox.
  const sent: string[] = [];
  await page.route(CONTACT_API, (route) => {
    sent.push(route.request().postData() ?? '');
    return route.fulfill({ status: 202, body: '' });
  });
  await page.getByTestId('contact-submit').click();

  await expect(page.getByTestId('contact-toast-message')).toHaveText(
    'Thank you, your message has been sent.',
    { timeout: 60_000 },
  );
  expect(sent).toHaveLength(1);
  expect(sent[0]).toContain(message.body);
  await expect(page.getByTestId('contact-body')).toHaveValue('');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no serious violation and does not scroll sideways, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await open(page);
    await page.getByTestId('contact-submit').click();
    await expect(page.getByTestId('contact-name-error')).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);

    await fill(page);
    await expect(token(page)).toHaveValue(/.+/, { timeout: 60_000 });
    await page.route(CONTACT_API, (route) => route.fulfill({ status: 503, body: '' }));
    await page.getByTestId('contact-submit').click();
    await expect(page.getByTestId('contact-toast')).toBeVisible();
    await expectNoSeriousAccessibilityViolations(page);
    await expectNoHorizontalOverflow(page);
  });
}

test('is reached from the menu, the home page, the CV and the sitemap', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('nav-contact')).toHaveAttribute('href', '/contact');
  await page.getByTestId('closing-contact').click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByTestId('contact-page')).toBeVisible();

  await page.goto('/vi/cv');
  await expect(page.getByTestId('cv-contact')).toHaveText('Liên hệ tôi');
  await page.getByTestId('cv-contact').click();
  await expect(page).toHaveURL(/\/vi\/contact$/);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await page.getByTestId('contact-privacy-link').click();
  await expect(page).toHaveURL(/\/vi\/privacy$/);

  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/contact</loc>');
  expect(sitemap).toContain('/vi/contact</loc>');
});

test('without scripts it says so and cannot send', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/contact');

  await expect(page.getByTestId('contact-noscript')).toBeVisible();
  await expect(page.getByTestId('contact-submit')).toBeDisabled();
  await context.close();
});
