import { act, screen } from '@testing-library/react';
import { createApi } from '@/lib/api';
import { readRuntimeConfig } from '@/lib/config';
import { renderApp } from '../support/render';
import { server, signedOut } from '../support/server';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '@/App';

afterEach(() => {
  delete window.__CONFIG__;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('admin application', () => {
  it('shows the login when it is configured and nobody is signed in', async () => {
    server.use(signedOut);

    renderApp('/');

    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();
    expect(screen.queryByTestId('admin-config-error')).not.toBeInTheDocument();
  });

  it('says so when the runtime configuration is missing', () => {
    render(
      <MemoryRouter>
        <App config={null} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('runtime configuration is missing');
  });

  it('mounts with the configuration found on the window', async () => {
    server.use(signedOut);
    window.__CONFIG__ = { apiUrl: '/' };
    document.body.innerHTML = '<div id="root"></div>';

    await act(async () => {
      await import('@/main');
    });

    expect(await screen.findByTestId('login-form')).toBeInTheDocument();
  });

  it('fails loudly when the page has no mount point', async () => {
    await expect(import('@/main')).rejects.toThrow('#root');
  });
});

describe('runtime configuration', () => {
  it('reads the value written at start-up', () => {
    window.__CONFIG__ = { apiUrl: ' https://api.example.test ' };

    expect(readRuntimeConfig()).toEqual({
      apiUrl: 'https://api.example.test',
      turnstileSiteKey: '',
    });
  });

  it.each([undefined, {}, { apiUrl: '' }, { apiUrl: '   ' }])('rejects %j', (value) => {
    window.__CONFIG__ = value;

    expect(readRuntimeConfig()).toBeNull();
  });

  it.each([
    ['/', 'https://admin.example.test/health'],
    ['https://api.example.test/', 'https://api.example.test/health'],
    ['/backend', 'https://admin.example.test/backend/health'],
  ])('builds API calls for the address %s', async (apiUrl, expected) => {
    const requested: string[] = [];
    const client = createApi({ apiUrl, turnstileSiteKey: '' }, 'https://admin.example.test');

    await client.GET('/health', {
      fetch: async (request: Request) => {
        requested.push(request.url);
        return Response.json({ status: 'healthy' });
      },
    });

    expect(requested).toEqual([expected]);
  });
});
