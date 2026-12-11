import { act, fireEvent, screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { dropTurnstileScript, type TurnstileOptions } from '@/components/contact/turnstile-loader';

// The public test key of Cloudflare; not a secret.
export const SITE_KEY = '1x00000000000000000000AA';
export const CONTACT_URL = '*/api/public/contact';

export const server = setupServer();

export const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

/** Records every request of the form and answers it with `respond`. */
export function api(
  respond: () => Response | Promise<Response> = () => new HttpResponse(null, { status: 202 }),
) {
  const bodies: Record<string, string>[] = [];
  server.use(
    http.post(CONTACT_URL, async ({ request }) => {
      bodies.push((await request.json()) as Record<string, string>);
      return respond();
    }),
  );
  return bodies;
}

/** A stand-in for `window.turnstile`; it keeps the options of the last widget. */
export function fakeTurnstile() {
  const drawn: TurnstileOptions[] = [];
  const fake = {
    render: vi.fn((_host: HTMLElement, options: TurnstileOptions) => {
      drawn.push(options);
      return `widget-${drawn.length}`;
    }),
    reset: vi.fn(),
    remove: vi.fn(),
    drawn,
    last: () => drawn[drawn.length - 1]!,
  };
  return fake;
}

export const scripts = () =>
  Array.from(document.querySelectorAll<HTMLScriptElement>('script[src*="turnstile"]'));

/** Lets the pending promises (script, render) run. */
export const settle = () => act(async () => undefined);

/** What a browser does when the script of Cloudflare has run. */
export async function runScript(turnstile: ReturnType<typeof fakeTurnstile>) {
  window.turnstile = turnstile;
  await act(async () => {
    scripts()[0]!.onload!(new Event('load'));
  });
}

export async function giveToken(turnstile: ReturnType<typeof fakeTurnstile>, token = 'token-1') {
  await act(async () => turnstile.last().callback(token));
}

export function forgetTurnstile() {
  dropTurnstileScript();
  delete window.turnstile;
}

export const input = (field: 'name' | 'email' | 'body') =>
  screen.getByTestId<HTMLInputElement>(`contact-${field}`);

export function type(field: 'name' | 'email' | 'body', value: string) {
  fireEvent.change(input(field), { target: { value } });
}

export const VALID = {
  name: 'An Nguyen',
  email: 'an@example.test',
  body: 'Hello, this is a test message.',
};

export function fill() {
  type('name', VALID.name);
  type('email', VALID.email);
  type('body', VALID.body);
}

export const press = () => fireEvent.click(screen.getByTestId('contact-submit'));

export const toast = () => screen.queryByTestId('contact-toast-message')?.textContent ?? null;
