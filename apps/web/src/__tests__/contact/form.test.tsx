import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { renderToStaticMarkup } from 'react-dom/server';
import ContactPage from '@/app/[locale]/contact/page';
import {
  SITE_KEY,
  VALID,
  api,
  fakeTurnstile,
  fill,
  forgetTurnstile,
  giveToken,
  input,
  params,
  press,
  scripts,
  server,
  settle,
  toast,
  type,
} from './support';

const content = vi.hoisted(() => ({ getPage: vi.fn() }));
vi.mock('@/lib/api/content', () => content);

let turnstile = fakeTurnstile();

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
beforeEach(() => {
  vi.stubEnv('FEATURE_CONTACT', 'true');
  vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
  content.getPage.mockResolvedValue({ kind: 'ok', data: {}, stale: false });
  turnstile = fakeTurnstile();
});
afterEach(() => {
  server.resetHandlers();
  forgetTurnstile();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const open = async (locale = 'en') => {
  render(await ContactPage(params(locale)));
};

/** A page whose script has run and whose widget has given a token. */
async function openVerified() {
  window.turnstile = turnstile;
  await open();
  fill();
  await settle();
  await giveToken(turnstile);
}

const problem = (status: number, body: object = {}, headers: Record<string, string> = {}) =>
  HttpResponse.json({ status, ...body }, { status, headers });

describe('before the page is interactive (NFR1.2)', () => {
  it('is a POST form with a button that is off and fields that take no text', async () => {
    const html = renderToStaticMarkup(await ContactPage(params('en')));
    const page = new DOMParser().parseFromString(html, 'text/html');
    const form = page.querySelector('form')!;

    expect(form.getAttribute('method')).toBe('post');
    expect(form.hasAttribute('action')).toBe(false);
    expect(page.querySelector('[data-testid="contact-submit"]')!.hasAttribute('disabled')).toBe(
      true,
    );
    expect(page.querySelector('[data-testid="contact-name"]')!.hasAttribute('readonly')).toBe(true);
    expect(html).toMatch(/<noscript>.*needs JavaScript.*<\/noscript>/);
    expect(html).not.toContain('challenges.cloudflare.com');
  });
});

describe('the form once it is ready', () => {
  it('focuses no field by itself and asks nothing of Cloudflare until a field is entered (NFR5.3, V16.4)', async () => {
    await open();

    expect(input('name')).not.toHaveFocus();
    expect(screen.getByTestId('contact-submit')).toBeEnabled();
    fireEvent.focus(screen.getByTestId('contact-submit'));
    expect(scripts()).toHaveLength(0);

    fireEvent.focus(input('email'));
    expect(scripts()).toHaveLength(1);

    type('name', 'A');
    type('name', 'An');
    expect(scripts()).toHaveLength(1);
  });

  it('keeps the honeypot out of sight, of Tab, of screen readers and of autofill (NFR3.3)', async () => {
    await open();

    const trap = screen.getByTestId('contact-website');
    expect(trap).toHaveAttribute('name', 'website');
    expect(trap).toHaveAttribute('tabindex', '-1');
    expect(trap).toHaveAttribute('autocomplete', 'off');
    expect(trap.closest('[aria-hidden="true"]')).toHaveClass('hp');
  });

  it('shows the errors under the fields, focuses the first and sends nothing', async () => {
    const bodies = api();
    await open();
    type('name', 'An');
    type('email', 'a@b');

    press();

    expect(input('email')).toHaveFocus();
    expect(input('email')).toHaveAttribute('aria-invalid', 'true');
    expect(input('email')).toHaveAccessibleDescription(
      'Enter a valid email address, such as name@example.com.',
    );
    expect(input('body')).toHaveAccessibleDescription('Please fill in this field.');
    expect(input('name')).not.toHaveAttribute('aria-invalid');
    expect(input('email').value).toBe('a@b');
    await settle();
    expect(bodies).toHaveLength(0);
  });

  it('checks a wrong field again while it is corrected', async () => {
    await open();
    press();
    expect(input('name')).toHaveFocus();

    type('body', 'short');
    expect(input('body')).toHaveAccessibleDescription('Write at least 10 characters.');
    type('body', 'long enough text');
    expect(screen.getByTestId('contact-body-error')).toBeEmptyDOMElement();
    expect(input('body')).not.toHaveAttribute('aria-invalid');
    type('name', 'x'.repeat(101));
    expect(input('name')).toHaveAccessibleDescription('Use at most 100 characters.');
    // Nothing is cut off a pasted text.
    expect(input('name')).not.toHaveAttribute('maxlength');
  });

  it('counts the trimmed message and reads the count aloud only near the limit', async () => {
    await open();
    const announcement = screen.getByTestId('contact-counter-announcement');

    type('body', '  abc  ');
    expect(screen.getByTestId('contact-counter')).toHaveTextContent('3/5000');
    expect(announcement).toHaveTextContent('');
    type('body', 'x'.repeat(4900));
    expect(announcement).toHaveTextContent('100 characters left.');
    type('body', 'x'.repeat(5002));
    expect(announcement).toHaveTextContent('2 characters over the limit.');
  });
});

describe('sending (US1.2 to US1.4)', () => {
  it('holds a press without a token, and sends once when the token arrives', async () => {
    const bodies = api();
    window.turnstile = turnstile;
    await open();
    fill();
    await settle();

    press();
    press();

    const button = screen.getByTestId('contact-submit');
    expect(button).toHaveTextContent('Verifying…');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(input('body')).toHaveAttribute('readonly');
    expect(toast()).toContain('The verification is not finished yet');
    await settle();
    expect(bodies).toHaveLength(0);

    await giveToken(turnstile);
    await waitFor(() => expect(toast()).toBe('Thank you, your message has been sent.'));
    await giveToken(turnstile, 'token-2');
    expect(bodies).toEqual([{ ...VALID, turnstileToken: 'token-1', website: '' }]);
  });

  it.each([
    [
      'breaks',
      () => void turnstile.last()['error-callback'](),
      'The verification could not be loaded',
    ],
    [
      'runs out of time',
      () => turnstile.last()['timeout-callback'](),
      'The verification is not finished yet',
    ],
  ])('gives the button back when the check %s while a press waits', async (_name, end, message) => {
    const bodies = api();
    window.turnstile = turnstile;
    await open();
    fill();
    await settle();
    press();

    await act(async () => end());

    const button = screen.getByTestId('contact-submit');
    expect(button).toHaveTextContent('Send');
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(toast()).toContain(message);
    await giveToken(turnstile);
    expect(bodies).toHaveLength(0);
  });

  it('sends the trimmed values with the token, thanks, empties the form and renews the token', async () => {
    const bodies = api();
    await openVerified();
    type('name', `  ${VALID.name}  `);

    press();

    await waitFor(() => expect(toast()).toBe('Thank you, your message has been sent.'));
    expect(bodies).toEqual([{ ...VALID, turnstileToken: 'token-1', website: '' }]);
    expect(input('name').value).toBe('');
    expect(input('body').value).toBe('');
    expect(input('name')).toHaveFocus();
    expect(turnstile.reset).toHaveBeenCalledTimes(1);
  });

  it('hides the thanks after 8 seconds and keeps the focus where it is', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api();
    await openVerified();
    press();
    await waitFor(() => expect(toast()).not.toBeNull());

    await act(() => vi.advanceTimersByTimeAsync(7000));
    expect(toast()).not.toBeNull();
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(toast()).toBeNull();
    expect(input('name')).toHaveFocus();
  });

  it('sends once however often the button is pressed, with the fields read only meanwhile', async () => {
    let answer: (response: Response) => void = () => undefined;
    const bodies = api(() => new Promise<Response>((resolve) => (answer = resolve)));
    await openVerified();

    press();
    press();
    fireEvent.submit(screen.getByTestId('contact-form'));

    const button = screen.getByTestId('contact-submit');
    await waitFor(() => expect(bodies).toHaveLength(1));
    expect(button).toHaveTextContent('Sending…');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    for (const field of ['name', 'email', 'body'] as const) {
      expect(input(field)).toHaveAttribute('readonly');
    }

    await act(async () => answer(new HttpResponse(null, { status: 202 })));
    await waitFor(() => expect(button).toHaveTextContent('Send'));
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(input('name')).not.toHaveAttribute('readonly');
    expect(bodies).toHaveLength(1);
  });

  it('sends what a bot put in the honeypot', async () => {
    const bodies = api();
    await openVerified();
    fireEvent.change(screen.getByTestId('contact-website'), { target: { value: 'spam' } });

    press();

    await waitFor(() => expect(bodies[0]?.website).toBe('spam'));
  });

  it('puts the errors of a 422 under their fields and keeps the text', async () => {
    api(() =>
      problem(422, {
        errors: [
          { field: 'body', code: 'too_long' },
          { field: 'email', code: 'invalid_format' },
        ],
      }),
    );
    await openVerified();

    press();

    await waitFor(() => expect(input('email')).toHaveFocus());
    expect(screen.getByTestId('contact-body-error')).toHaveTextContent(
      'Use at most 5000 characters.',
    );
    expect(input('body').value).toBe(VALID.body);
    expect(toast()).toBeNull();
    expect(turnstile.reset).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      '429 with a wait',
      () => problem(429, {}, { 'Retry-After': '90' }),
      'You have sent too many messages. Please try again in about 2 minutes.',
    ],
    [
      '429 without a wait',
      () => problem(429),
      'You have sent too many messages. Please try again later.',
    ],
    ['503', () => problem(503), 'Your message could not be sent. Please try again later.'],
    ['403', () => problem(403), 'Your message could not be sent. Please try again later.'],
    [
      'a 422 for the token only',
      () => problem(422, { errors: [{ field: 'turnstileToken', code: 'required' }] }),
      'Your message could not be sent. Please try again later.',
    ],
    [
      'a lost network',
      () => HttpResponse.error(),
      'Your message could not be sent. Please try again later.',
    ],
  ])('says so on %s, keeps the text and renews the token', async (_name, respond, message) => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    api(respond);
    await openVerified();

    press();

    await waitFor(() => expect(toast()).toBe(message));
    expect(input('name').value).toBe(VALID.name);
    expect(input('email').value).toBe(VALID.email);
    expect(input('body').value).toBe(VALID.body);
    expect(turnstile.reset).toHaveBeenCalledTimes(1);
    // The old token is gone: a new press waits for the new one.
    press();
    expect(screen.getByTestId('contact-submit')).toHaveTextContent('Verifying…');
    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('keeps one error, read aloud, until it is closed from the keyboard or the mouse', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api(() => problem(503));
    await openVerified();
    press();
    await waitFor(() => expect(toast()).not.toBeNull());

    await act(() => vi.advanceTimersByTimeAsync(60_000));

    expect(screen.getByRole('status')).toContainElement(screen.getByTestId('contact-toast'));
    expect(screen.getAllByTestId('contact-toast')).toHaveLength(1);
    const close = screen.getByRole('button', { name: 'Close the notification' });
    fireEvent.click(close);
    expect(toast()).toBeNull();
    expect(screen.getByTestId('contact-submit')).toHaveFocus();
  });

  it('shows the Vietnamese texts', async () => {
    await open('vi');
    press();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Mượn một');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('kỹ sư.');
    expect(screen.getByTestId('contact-name-error')).toHaveTextContent('Vui lòng điền ô này.');
    expect(screen.getByTestId('contact-submit')).toHaveTextContent('Gửi');
  });
});
