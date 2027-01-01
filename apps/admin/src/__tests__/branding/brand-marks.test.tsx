import { fireEvent, screen, waitFor } from '@testing-library/react';
import { HttpResponse, delay, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import {
  PUBLIC_BRANDING_URL,
  SESSION_BODY,
  SESSION_URL,
  server,
  signedOut,
} from '../support/server';
import { fakeMedia, image } from '../media/fakeMedia';
import { fakeBranding, publicOf, refOf, settings } from './fakeBranding';
import {
  PUBLIC_BRANDING_TIMEOUT_MS,
  parsePublicBranding,
} from '@/features/branding/publicBranding';
import { ownerYear } from '@/lib/owner-year';

let screenMedia: ReturnType<typeof installMedia> | null = null;

beforeEach(() => {
  screenMedia = installMedia({ wide: true });
  server.use(http.get(SESSION_URL, () => HttpResponse.json(SESSION_BODY)));
});

afterEach(() => {
  screenMedia?.uninstall();
  screenMedia = null;
  document.documentElement.removeAttribute('data-theme');
  vi.useRealTimers();
});

const logo = image(1);

describe('the sidebar (BR27.1)', () => {
  it.each([
    ['2026-12-31T16:30:00Z', 2026],
    ['2026-12-31T17:30:00Z', 2027],
  ])('writes the year of the owner, not the UTC one (%s)', async (now, year) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(now));
    fakeMedia([]);
    fakeBranding([], settings({ copyrightText: '© {year} {name}', siteName: 'Studio Anh' }));
    renderApp('/');

    expect(await screen.findByTestId('sidebar-copyright')).toHaveTextContent(
      `© ${year} Studio Anh`,
    );
  });

  it('shows the logo and the copyright of the site, and puts the admin theme on the page', async () => {
    const library = [logo];
    fakeMedia(library);
    fakeBranding(
      library,
      settings({
        copyrightText: '© {year} {name}',
        siteName: 'Studio Anh',
        adminTheme: 'verdigris',
        adminLogo: { light: refOf(logo), dark: null },
        version: 1,
      }),
    );
    renderApp('/');

    const brand = await screen.findByTestId('sidebar-brand-logo');
    expect(brand).toHaveAttribute('alt', 'Studio Anh');
    expect(brand).toHaveAttribute('src', expect.stringContaining(logo.publicPath));
    expect(screen.getByTestId('sidebar-copyright')).toHaveTextContent(
      `© ${ownerYear()} Studio Anh`,
    );
    await waitFor(() =>
      expect(document.documentElement).toHaveAttribute('data-theme', 'verdigris'),
    );
  });

  it('shows the name as text when there is no logo', async () => {
    const library = [logo];
    fakeMedia(library);
    fakeBranding(library, settings({ siteName: 'Studio Anh', version: 1 }));
    renderApp('/');

    expect(await screen.findByTestId('sidebar-brand-name')).toHaveTextContent('Studio Anh');
  });

  it('falls back to the name when the image fails', async () => {
    const library = [logo];
    fakeMedia(library);
    fakeBranding(library, settings({ adminLogo: { light: refOf(logo), dark: null }, version: 1 }));
    renderApp('/');

    fireEvent.error(await screen.findByTestId('sidebar-brand-logo'));

    expect(screen.getByTestId('sidebar-brand-name')).toHaveTextContent('Tien Anh');
  });

  it('keeps the old look when the read fails, answers HTML or is not the schema', async () => {
    for (const answer of [
      () => new HttpResponse(null, { status: 503 }),
      () => new HttpResponse('<html></html>', { headers: { 'content-type': 'text/html' } }),
      () => HttpResponse.json({ siteName: 5 }),
    ]) {
      server.use(http.get(PUBLIC_BRANDING_URL, answer));
      const view = renderApp('/');
      await screen.findByTestId('home-greeting');

      expect(screen.queryByTestId('sidebar-brand')).not.toBeInTheDocument();
      expect(screen.queryByTestId('sidebar-copyright')).not.toBeInTheDocument();
      expect(document.documentElement).toHaveAttribute('data-theme', 'workshop');
      view.unmount();
    }
  });

  it('sends no cookie and no credentials with the public read (D-S11)', async () => {
    const library = [logo];
    fakeMedia(library);
    const state = fakeBranding(library);
    // The mock server rebuilds the request and loses `credentials`, so the option is read where it is set.
    const spy = vi.spyOn(globalThis, 'fetch');
    renderApp('/');

    await waitFor(() => expect(state.publicRequests.length).toBeGreaterThan(0));
    const call = spy.mock.calls.find(([input]) => String(input).includes('/api/public/branding'));
    expect(call?.[1]?.credentials).toBe('omit');
    spy.mockRestore();
    const request = state.publicRequests[0]!;
    expect(request.headers.get('cookie')).toBeNull();
    expect(new URL(request.url).searchParams.get('lang')).toBe('en');
  });
});

describe('the sign-in page (BR27.1)', () => {
  it('shows the name, the copyright and the theme at once', async () => {
    server.use(signedOut);
    fakeBranding([], settings({ siteName: 'Studio Anh', adminTheme: 'arc', version: 1 }));
    renderApp('/login');

    expect(await screen.findByTestId('login-brand-name')).toHaveTextContent('Studio Anh');
    expect(screen.getByTestId('login-copyright')).toHaveTextContent(`© ${ownerYear()} Studio Anh`);
    // The colour set is put on the page by an effect after the name is drawn, so it is awaited like the sidebar's.
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-theme', 'arc'));
  });

  it('is usable with the defaults while the read is slow or fails, and never waits on it', async () => {
    server.use(
      signedOut,
      http.get(PUBLIC_BRANDING_URL, async () => {
        await delay(50);
        return new HttpResponse(null, { status: 500 });
      }),
    );
    renderApp('/login');

    expect(await screen.findByTestId('login-email')).toBeInTheDocument();
    expect(screen.queryByTestId('login-brand')).not.toBeInTheDocument();
    expect(screen.queryByTestId('login-copyright')).not.toBeInTheDocument();
  });
});

describe('the public read', () => {
  it('waits 1.5 seconds at most', () => {
    expect(PUBLIC_BRANDING_TIMEOUT_MS).toBe(1500);
  });

  it('copies only the known fields and refuses a path that leaves the site', () => {
    const good = publicOf(settings({ siteName: 'A' }));
    expect(parsePublicBranding({ ...good, extra: 'x' })).toEqual(good);
    expect(
      parsePublicBranding({
        ...good,
        favicon: { path: '//evil.test/x.png', width: 256, height: 256, alt: null },
      }),
    ).toBeNull();
    expect(parsePublicBranding({ ...good, logoDisplayMode: 'other' })).toBeNull();
    expect(parsePublicBranding(null)).toBeNull();
  });
});
