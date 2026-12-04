import { act, render, screen } from '@testing-library/react';
import { App } from '@/App';
import { createApi } from '@/lib/api';
import { readRuntimeConfig } from '@/lib/config';

afterEach(() => {
  delete window.__CONFIG__;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('admin placeholder', () => {
  it('shows the placeholder when configured', () => {
    render(<App config={{ apiUrl: '/' }} />);

    expect(screen.getByRole('heading', { name: 'Portfolio admin' })).toBeInTheDocument();
    expect(screen.getByTestId('admin-ready')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says so when the runtime configuration is missing', () => {
    render(<App config={null} />);

    expect(screen.getByRole('alert')).toHaveTextContent('runtime configuration is missing');
  });

  it('mounts with the configuration found on the window', async () => {
    window.__CONFIG__ = { apiUrl: '/' };
    document.body.innerHTML = '<div id="root"></div>';

    await act(async () => {
      await import('@/main');
    });

    expect(screen.getByTestId('admin-ready')).toBeInTheDocument();
  });

  it('fails loudly when the page has no mount point', async () => {
    await expect(import('@/main')).rejects.toThrow('#root');
  });
});

describe('runtime configuration', () => {
  it('reads the value written at start-up', () => {
    window.__CONFIG__ = { apiUrl: ' https://api.example.test ' };

    expect(readRuntimeConfig()).toEqual({ apiUrl: 'https://api.example.test' });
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
    const client = createApi({ apiUrl }, 'https://admin.example.test');

    await client.GET('/health', {
      fetch: async (request: Request) => {
        requested.push(request.url);
        return Response.json({ status: 'healthy' });
      },
    });

    expect(requested).toEqual([expected]);
  });
});
