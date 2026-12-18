import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { RECOVERY_DISMISSED_KEY } from '@/lib/browserStorage';
import { installMedia } from '../support/media';
import { renderApp, submitAppCode } from '../support/render';
import {
  FAKE_PASSWORD,
  LOGIN_URL,
  LOGOUT_URL,
  OWNER_EMAIL,
  SESSION_BODY,
  SESSION_URL,
  VERIFY_URL,
  problem,
  server,
} from '../support/server';

const EXPIRES = SESSION_BODY.expiresAt;

function session(extra: Partial<typeof SESSION_BODY> = {}) {
  server.use(
    http.get(SESSION_URL, () =>
      HttpResponse.json({
        ...SESSION_BODY,
        twoFactorEnabled: true,
        recoveryCodesRemaining: 8,
        ...extra,
      }),
    ),
  );
}

/**
 * Signs in through L1 and the second step, so that the shell opens with the details of the session not loaded yet.
 * `afterLogin` answers the `session` calls that follow the login.
 */
async function signInThen(afterLogin: () => Response | Promise<Response>) {
  let signedIn = false;
  server.use(
    http.get(SESSION_URL, () => (signedIn ? afterLogin() : problem(401, 'unauthenticated'))),
    http.post(LOGIN_URL, () => HttpResponse.json({ next: 'verify' })),
    http.post(VERIFY_URL, () => {
      signedIn = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const user = userEvent.setup();
  renderApp('/login');
  await user.type(await screen.findByTestId('login-email'), OWNER_EMAIL);
  await user.type(screen.getByTestId('login-password'), FAKE_PASSWORD);
  await user.click(screen.getByTestId('login-submit'));
  await submitAppCode(user);
  return user;
}

let media: ReturnType<typeof installMedia> | null = null;

afterEach(() => {
  media?.uninstall();
  media = null;
});

describe('the sidebar', () => {
  it('has two dimmed items (Blog and Launch check) that are not links, are skipped by Tab and do nothing when clicked', async () => {
    session();
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    const items = screen.getAllByTestId('sidebar-item');
    // Messages (u2-admin-inbox), Media (u5-media) and the content screens (u6-admin-content) are real links.
    expect(items).toHaveLength(2);
    for (const page of ['profile', 'experiences', 'skills', 'projects', 'pages', 'branding']) {
      expect(screen.getByTestId('sidebar-' + page)).toHaveAttribute('href', '/' + page);
    }
    expect(screen.getByTestId('sidebar-messages')).toHaveAttribute('href', '/messages');
    expect(screen.getByTestId('sidebar-media')).toHaveAttribute('href', '/media');
    for (const item of items) {
      expect(item).toHaveAttribute('role', 'link');
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).not.toHaveAttribute('tabindex');
      expect(item.parentElement?.tagName).toBe('LI');
      expect(item).toHaveTextContent('Coming soon');
    }
    await user.click(items[0]!);
    expect(screen.getByTestId('home-greeting')).toBeInTheDocument();

    // Tab visits only buttons: never one of the dimmed items.
    for (let step = 0; step < 14; step += 1) {
      await user.tab();
      expect(items).not.toContain(document.activeElement);
    }
  });

  it('is a labelled navigation and the page has one main, one header and one h1', async () => {
    session();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.getByRole('navigation', { name: 'Admin navigation' })).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('signs out from the sidebar', async () => {
    session();
    let calls = 0;
    server.use(
      http.post(LOGOUT_URL, () => {
        calls += 1;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('sidebar-logout'));

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
    expect(calls).toBe(1);
  });

  it('keeps the frame and says so when signing out from the sidebar fails', async () => {
    session();
    server.use(http.post(LOGOUT_URL, () => problem(500, 'internal_error')));
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('sidebar-logout'));

    expect(await screen.findByTestId('sidebar-logout-error')).toBeInTheDocument();
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
  });
});

describe('the drawer below 1024 px', () => {
  async function openNarrow() {
    media = installMedia({ wide: false });
    session();
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');
    return user;
  }

  it('shows a menu button instead of the fixed sidebar', async () => {
    await openNarrow();

    expect(screen.getByTestId('menu-button')).toBeInTheDocument();
    expect(screen.queryByTestId('sidebar-column')).not.toBeInTheDocument();
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
  });

  it('opens as a dialog, takes the focus, makes the page behind inert and keeps Tab inside', async () => {
    const user = await openNarrow();
    await user.click(screen.getByTestId('menu-button'));

    const drawer = screen.getByRole('dialog', { name: 'Admin navigation' });
    expect(drawer).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByTestId('drawer-close')).toHaveFocus();
    expect(screen.getByTestId('menu-button').closest('[inert]')).not.toBeNull();
    expect(within(drawer).getAllByTestId('sidebar-item')).toHaveLength(2);

    // Forward from the last control goes round to the first; Shift+Tab from the first goes to the last.
    screen.getByTestId('sidebar-logout').focus();
    await user.tab();
    expect(screen.getByTestId('drawer-close')).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByTestId('sidebar-logout')).toHaveFocus();
  });

  it('closes with Escape and gives the focus back to the menu button', async () => {
    const user = await openNarrow();
    await user.click(screen.getByTestId('menu-button'));

    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
    expect(screen.getByTestId('menu-button')).toHaveFocus();
    expect(screen.getByTestId('menu-button').closest('[inert]')).toBeNull();
  });

  it('closes with its button and with the backdrop', async () => {
    const user = await openNarrow();
    await user.click(screen.getByTestId('menu-button'));
    await user.click(screen.getByTestId('drawer-close'));
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();

    await user.click(screen.getByTestId('menu-button'));
    await user.click(screen.getByTestId('drawer-backdrop'));
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
  });

  it('closes by itself when the window becomes wide, and shows the fixed sidebar', async () => {
    const user = await openNarrow();
    await user.click(screen.getByTestId('menu-button'));
    expect(screen.getByTestId('drawer')).toBeInTheDocument();

    media!.setWide(true);

    await waitFor(() => expect(screen.queryByTestId('drawer')).not.toBeInTheDocument());
    expect(screen.getByTestId('sidebar-column')).toBeInTheDocument();
    expect(screen.queryByTestId('menu-button')).not.toBeInTheDocument();
  });

  it('does not open again by itself when the window narrows again', async () => {
    const user = await openNarrow();
    await user.click(screen.getByTestId('menu-button'));
    media!.setWide(true);
    await waitFor(() => expect(screen.queryByTestId('drawer')).not.toBeInTheDocument());

    media!.setWide(false);

    await waitFor(() => expect(screen.getByTestId('menu-button')).toBeInTheDocument());
    expect(screen.queryByTestId('drawer')).not.toBeInTheDocument();
  });
});

describe('recovery alerts', () => {
  it.each([[8], [3]])('shows no warning when %i codes are left', async (remaining) => {
    session({ recoveryCodesRemaining: remaining });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.queryByTestId('recovery-warning')).not.toBeInTheDocument();
  });

  it.each([[2], [1], [0]])(
    'shows the warning with the guide when %i codes are left',
    async (remaining) => {
      session({ recoveryCodesRemaining: remaining });
      renderApp('/');
      await screen.findByTestId('home-greeting');

      const warning = screen.getByTestId('recovery-warning');
      expect(warning).toHaveAttribute('role', 'status');
      expect(warning).toHaveTextContent('reset-admin-2fa');
      expect(warning).toHaveTextContent(
        remaining === 0 ? 'No recovery codes are left' : `Only ${remaining} recovery code(s) left`,
      );
      expect(within(warning).queryByRole('button')).not.toBeInTheDocument();
    },
  );

  it('shows no warning while the number is not known', async () => {
    await signInThen(() => new Promise<Response>(() => undefined));

    expect(await screen.findByTestId('home-loading')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByTestId('admin-shell')).toBeInTheDocument();
    expect(screen.queryByTestId('recovery-warning')).not.toBeInTheDocument();
  });

  it('shows no reminder unless the session was opened with a recovery code', async () => {
    session({ recoveryCodesRemaining: 5 });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.queryByTestId('recovery-reminder')).not.toBeInTheDocument();
  });

  it('shows the reminder, closes it for the tab and keeps the warning', async () => {
    session({ usedRecoveryCodeThisSession: true, recoveryCodesRemaining: 2 });
    const user = userEvent.setup();
    const first = renderApp('/');
    await screen.findByTestId('home-greeting');
    expect(screen.getByTestId('recovery-reminder')).toHaveTextContent('2 recovery code(s) left.');
    expect(screen.getByTestId('recovery-warning')).toBeInTheDocument();

    await user.click(screen.getByTestId('recovery-reminder-dismiss'));

    expect(screen.queryByTestId('recovery-reminder')).not.toBeInTheDocument();
    expect(screen.getByTestId('recovery-warning')).toBeInTheDocument();
    expect(window.sessionStorage.getItem(RECOVERY_DISMISSED_KEY)).toBe(EXPIRES);

    // A reload of the page: the flag is in sessionStorage, so the reminder stays closed and the warning shows.
    first.unmount();
    renderApp('/');
    await screen.findByTestId('home-greeting');
    expect(screen.queryByTestId('recovery-reminder')).not.toBeInTheDocument();
    expect(screen.getByTestId('recovery-warning')).toBeInTheDocument();
  });

  it('does not let an old flag swallow the reminder of a new session', async () => {
    window.sessionStorage.setItem(RECOVERY_DISMISSED_KEY, '2026-12-01T09:00:00+00:00');
    session({ usedRecoveryCodeThisSession: true, recoveryCodesRemaining: 6 });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.getByTestId('recovery-reminder')).toBeInTheDocument();
  });

  it('ignores a flag that is not a time', async () => {
    window.sessionStorage.setItem(RECOVERY_DISMISSED_KEY, 'true');
    session({ usedRecoveryCodeThisSession: true, recoveryCodesRemaining: 6 });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.getByTestId('recovery-reminder')).toBeInTheDocument();
  });

  it('clears the flag when the owner signs out, and keeps it when signing out fails', async () => {
    window.sessionStorage.setItem(RECOVERY_DISMISSED_KEY, EXPIRES);
    session({ usedRecoveryCodeThisSession: true });
    server.use(http.post(LOGOUT_URL, () => problem(500, 'internal_error')));
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('account-menu-button'));
    await user.click(screen.getByTestId('logout-button'));
    await screen.findByTestId('logout-error');
    expect(window.sessionStorage.getItem(RECOVERY_DISMISSED_KEY)).toBe(EXPIRES);

    server.use(http.post(LOGOUT_URL, () => new HttpResponse(null, { status: 204 })));
    await user.click(screen.getByTestId('logout-button'));
    await screen.findByTestId('login-form');
    expect(window.sessionStorage.getItem(RECOVERY_DISMISSED_KEY)).toBeNull();
  });
});

describe('the home page', () => {
  it('shows the greeting and the security status', async () => {
    session({ recoveryCodesRemaining: 7 });
    renderApp('/');

    expect(await screen.findByTestId('home-greeting')).toHaveTextContent(OWNER_EMAIL);
    expect(screen.getByTestId('security-two-factor')).toHaveTextContent('On');
    expect(screen.getByTestId('security-recovery-remaining')).toHaveTextContent('7');
  });

  it('shows two-step verification as off when it is not on', async () => {
    session({ twoFactorEnabled: false, recoveryCodesRemaining: 0 });
    renderApp('/');
    await screen.findByTestId('home-greeting');

    expect(screen.getByTestId('security-two-factor')).toHaveTextContent('Off');
    expect(screen.queryByTestId('recovery-warning')).not.toBeInTheDocument();
  });

  it('keeps the frame while it waits, and says so with Try again when the details fail', async () => {
    let calls = 0;
    const user = await signInThen(() => {
      calls += 1;
      return calls === 1
        ? HttpResponse.error()
        : HttpResponse.json({ ...SESSION_BODY, twoFactorEnabled: true });
    });

    expect(await screen.findByTestId('home-load-failed')).toBeInTheDocument();
    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    await user.click(screen.getByTestId('home-retry'));

    expect(await screen.findByTestId('home-greeting')).toBeInTheDocument();
  });
});

describe('the language switch', () => {
  it('changes the language of the frame and of the page', async () => {
    session();
    const user = userEvent.setup();
    renderApp('/');
    await screen.findByTestId('home-greeting');

    await user.click(screen.getByTestId('lang-vi'));

    expect(document.documentElement.lang).toBe('vi');
    expect(screen.getByRole('navigation', { name: 'Điều hướng quản trị' })).toBeInTheDocument();
    expect(screen.getByTestId('security-summary')).toHaveTextContent('Trạng thái bảo mật');
    expect(screen.getAllByTestId('sidebar-item')[0]).toHaveTextContent('Sắp có');
  });
});
