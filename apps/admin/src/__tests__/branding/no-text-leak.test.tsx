import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { server } from '../support/server';
import { fakeMedia, image } from '../media/fakeMedia';
import { BRANDING_URL, fakeBranding, settings } from './fakeBranding';

/** NFR24.2: when the screen fails, the words being typed (site name, copyright) go nowhere but into the save the owner asked for. */
const TYPED_NAME = 'Zq-Typed-Name-8841';
const TYPED_COPYRIGHT = 'Zq-Typed-Copyright-8841 {year}';
const MARKERS = ['Zq-Typed-Name-8841', 'Zq-Typed-Copyright-8841'];

let screenMedia: ReturnType<typeof installMedia> | null = null;
const library = [image(1)];

interface Seen {
  readonly method: string;
  readonly url: string;
  readonly body: string;
}

let seen: Seen[] = [];
let consoleText: string[] = [];
let beacon: ReturnType<typeof vi.fn>;

async function bodyOf(input: RequestInfo | URL, init?: RequestInit): Promise<string> {
  if (typeof init?.body === 'string') return init.body;
  if (input instanceof Request) return input.clone().text();
  return '';
}

beforeEach(() => {
  screenMedia = installMedia({ wide: true });
  seen = [];
  consoleText = [];
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      consoleText.push(
        args.map((arg) => (arg instanceof Error ? arg.message : String(arg))).join(' '),
      );
    });
  }
  beacon = vi.fn(() => true);
  Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
  const real = globalThis.fetch;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();
    seen.push({ method, url, body: await bodyOf(input, init) });
    return real(input, init);
  });
});

afterEach(() => {
  screenMedia?.uninstall();
  screenMedia = null;
  vi.restoreAllMocks();
});

/** Opens the screen, types, lets the test change the server (`beforeSave`), then saves. */
async function typeAndSave(beforeSave: (state: ReturnType<typeof fakeBranding>) => void) {
  fakeMedia(library);
  const state = fakeBranding(library, settings());
  const user = userEvent.setup();
  renderApp('/branding');
  await screen.findByTestId('branding-form');
  await user.type(screen.getByTestId('branding-site-name'), TYPED_NAME);
  fireEvent.change(screen.getByTestId('branding-copyright'), {
    target: { value: TYPED_COPYRIGHT },
  });
  beforeSave(state);
  await user.click(screen.getByTestId('branding-save'));
  return state;
}

function expectNoLeak() {
  for (const line of consoleText) {
    for (const marker of MARKERS) expect(line).not.toContain(marker);
  }
  expect(beacon).not.toHaveBeenCalled();
  for (const request of seen) {
    const isSave = request.method === 'PUT' && /\/api\/admin\/branding$/.test(request.url);
    if (!isSave) {
      for (const marker of MARKERS) {
        expect(`${request.url} ${request.body}`).not.toContain(marker);
      }
    }
  }
  // Nothing was sent to a place that is not the API of the site: no report, no log address.
  for (const request of seen) {
    expect(new URL(request.url, 'http://localhost').pathname).toMatch(/^\/(api|media)\//);
  }
}

describe('a failure of the screen keeps the typed text at home (NFR24.2)', () => {
  it('after a 422', async () => {
    await typeAndSave((state) => {
      state.invalid = [{ field: 'copyrightText', code: 'unknown_placeholder', detail: '{foo}' }];
    });
    await screen.findByTestId('branding-copyright-error');

    expectNoLeak();
  });

  it('after a 409', async () => {
    await typeAndSave((state) => {
      state.stored = { ...state.stored, version: 3 };
    });
    await screen.findByTestId('branding-conflict-warning');

    expectNoLeak();
  });

  it('after a 500 on the save', async () => {
    fakeMedia(library);
    fakeBranding(library, settings());
    server.use(
      http.put(BRANDING_URL, () =>
        HttpResponse.json(
          { type: 'x', title: 'boom', status: 500, code: 'internal_error', traceId: 'abc' },
          { status: 500, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp('/branding');
    await screen.findByTestId('branding-form');
    await user.type(screen.getByTestId('branding-site-name'), TYPED_NAME);
    fireEvent.change(screen.getByTestId('branding-copyright'), {
      target: { value: TYPED_COPYRIGHT },
    });
    await user.click(screen.getByTestId('branding-save'));
    await screen.findByTestId('branding-status');

    expectNoLeak();
    expect(screen.getByTestId('branding-site-name')).toHaveValue(TYPED_NAME);
  });

  it('after a network failure on the save', async () => {
    fakeMedia(library);
    fakeBranding(library, settings());
    server.use(http.put(BRANDING_URL, () => HttpResponse.error()));
    const user = userEvent.setup();
    renderApp('/branding');
    await screen.findByTestId('branding-form');
    await user.type(screen.getByTestId('branding-site-name'), TYPED_NAME);
    await user.click(screen.getByTestId('branding-save'));
    await screen.findByTestId('branding-status');

    expectNoLeak();
    expect(screen.getByTestId('branding-site-name')).toHaveValue(TYPED_NAME);
  });
});
