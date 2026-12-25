import { act, render, screen } from '@testing-library/react';
import ContactPage from '@/app/[locale]/contact/page';
import { TURNSTILE_SCRIPT_URL } from '@/components/contact/turnstile-loader';
import {
  SITE_KEY,
  fakeTurnstile,
  fill,
  forgetTurnstile,
  giveToken,
  params,
  press,
  runScript,
  scripts,
  settle,
  toast,
  type,
} from './support';

const content = vi.hoisted(() => ({ getPage: vi.fn() }));
vi.mock('@/lib/api/content', () => content);

const BROKEN = 'The verification could not be loaded. Press “Send the slip” to try again.';
const NOT_YET = 'The verification is not finished yet';

let turnstile = fakeTurnstile();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv('FEATURE_CONTACT', 'true');
  vi.stubEnv('TURNSTILE_SITE_KEY', SITE_KEY);
  content.getPage.mockResolvedValue({ kind: 'ok', data: {}, stale: false });
  turnstile = fakeTurnstile();
});
afterEach(() => {
  forgetTurnstile();
  document.documentElement.className = '';
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const open = async (locale = 'en') => render(await ContactPage(params(locale)));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('loading the widget (NFR3.2, NFR5.3, NFR5.4)', () => {
  it('inserts one script with explicit rendering and draws one widget in the kept place', async () => {
    await open('vi');
    type('name', 'An');

    expect(scripts()).toHaveLength(1);
    expect(scripts()[0]!.src).toBe(TURNSTILE_SCRIPT_URL);
    expect(screen.getByTestId('contact-turnstile')).toHaveClass('contact-turnstile');

    await runScript(turnstile);
    type('name', 'An Nguyen');

    expect(turnstile.render).toHaveBeenCalledTimes(1);
    expect(turnstile.render.mock.calls[0]![0]).toBe(screen.getByTestId('contact-turnstile'));
    expect(turnstile.last()).toMatchObject({ sitekey: SITE_KEY, language: 'vi', theme: 'light' });
  });

  it('is broken when nothing arrives in 10 seconds, and a late token takes the notice away', async () => {
    await open();
    type('name', 'An');

    await wait(9999);
    expect(toast()).toBeNull();
    await wait(1);
    expect(toast()).toBe(BROKEN);

    await runScript(turnstile);
    await giveToken(turnstile);
    expect(toast()).toBeNull();
  });

  it('has no time limit once the widget is drawn: it may be waiting for the visitor', async () => {
    window.turnstile = turnstile;
    await open();
    type('name', 'An');
    await settle();

    await wait(60_000);

    expect(toast()).toBeNull();
  });

  it('inserts the script again on Send after it failed to load', async () => {
    await open();
    fill();
    const first = scripts()[0]!;
    await act(async () => {
      first.onerror!(new Event('error'));
    });
    expect(toast()).toBe(BROKEN);

    press();

    expect(toast()).toContain(NOT_YET);
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0]).not.toBe(first);
    await runScript(turnstile);
    expect(turnstile.render).toHaveBeenCalledTimes(1);
  });

  it('replaces a script that hangs when Send is pressed', async () => {
    await open();
    fill();
    const first = scripts()[0]!;
    await wait(10_000);

    press();

    expect(first.isConnected).toBe(false);
    expect(scripts()).toHaveLength(1);
  });

  it('treats a script without the widget object as broken', async () => {
    await open();
    type('name', 'An');

    await act(async () => {
      scripts()[0]!.onload!(new Event('load'));
    });

    expect(toast()).toBe(BROKEN);
  });

  it('loads on a press of Send even when no value has changed', async () => {
    await open();

    press();

    expect(scripts()).toHaveLength(1);
  });

  it('draws the widget again on Send after the widget reported an error', async () => {
    window.turnstile = turnstile;
    await open();
    fill();
    await settle();
    await act(async () => {
      expect(turnstile.last()['error-callback']()).toBe(true);
    });
    expect(toast()).toBe(BROKEN);

    press();
    await settle();

    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
    expect(turnstile.render).toHaveBeenCalledTimes(2);
  });

  it('is broken when the widget cannot be drawn', async () => {
    turnstile.render.mockImplementation(() => {
      throw new Error('bad key');
    });
    window.turnstile = turnstile;
    await open();

    type('name', 'An');
    await settle();

    expect(toast()).toBe(BROKEN);
  });
});

describe('the life of a token', () => {
  async function verified() {
    window.turnstile = turnstile;
    const view = await open();
    fill();
    await settle();
    await giveToken(turnstile);
    return view;
  }

  it.each(['expired-callback', 'timeout-callback'] as const)(
    'is gone after %s',
    async (callback) => {
      await verified();

      await act(async () => turnstile.last()[callback]());
      press();

      expect(toast()).toContain(NOT_YET);
      expect(turnstile.reset).toHaveBeenCalledTimes(callback === 'expired-callback' ? 1 : 0);
    },
  );

  it('is asked again, in the new colours, when the colour mode changes', async () => {
    await verified();

    await act(async () => {
      document.documentElement.classList.add('dark');
    });
    await settle();

    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
    expect(turnstile.last().theme).toBe('dark');
    press();
    expect(toast()).toContain(NOT_YET);
  });

  it('removes the widget when the page is left', async () => {
    const view = await verified();

    view.unmount();

    expect(turnstile.remove).toHaveBeenCalledWith('widget-1');
  });
});
