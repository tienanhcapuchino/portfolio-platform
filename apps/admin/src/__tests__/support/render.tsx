import { render, screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { App } from '@/App';
import type { AuthApi } from '@/features/auth/authApi';
import { APP_CODE } from './server';

/** The second step of a login with an app code: type the code on L2 and send it. */
export async function submitAppCode(user: UserEvent, code = APP_CODE) {
  await user.type(await screen.findByTestId('two-factor-code'), code);
  await user.click(screen.getByTestId('two-factor-submit'));
}

/** The admin at a path, with the real calls going to the mock server. */
export function renderApp(path = '/', api?: AuthApi) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App config={{ apiUrl: '/' }} api={api} />
    </MemoryRouter>,
  );
}
