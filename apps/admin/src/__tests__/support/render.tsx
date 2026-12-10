import { render, screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '@/App';
import type { AuthApi } from '@/features/auth/authApi';
import type { RuntimeConfig } from '@/lib/config';
import { APP_CODE } from './server';

/** The second step of a login with an app code: type the code on L2 and send it. */
export async function submitAppCode(user: UserEvent, code = APP_CODE) {
  await user.type(await screen.findByTestId('two-factor-code'), code);
  await user.click(screen.getByTestId('two-factor-submit'));
}

/** A site key that makes L1 draw the widget; the tests give it a fake `window.turnstile`. */
export const TEST_SITE_KEY = 'test-site-key';

/** The admin at a path, with the real calls going to the mock server. The bot check is off unless `config` turns it on. */
export function renderApp(path = '/', api?: AuthApi, config: Partial<RuntimeConfig> = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App config={{ apiUrl: '/', turnstileSiteKey: '', ...config }} api={api} />
    </MemoryRouter>,
  );
}
