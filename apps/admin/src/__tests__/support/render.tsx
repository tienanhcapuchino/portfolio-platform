import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '@/App';
import type { AuthApi } from '@/features/auth/authApi';

/** The admin at a path, with the real calls going to the mock server. */
export function renderApp(path = '/', api?: AuthApi) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App config={{ apiUrl: '/' }} api={api} />
    </MemoryRouter>,
  );
}
