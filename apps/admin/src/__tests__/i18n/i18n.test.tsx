import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider, LANGUAGE_STORAGE_KEY, detectLanguage, useI18n } from '@/i18n/I18nProvider';
import { dictionaries, vi as vietnamese } from '@/i18n/messages';
import { renderApp } from '../support/render';
import { server, signedOut } from '../support/server';

function Probe() {
  const { lang, t, errorText } = useI18n();
  return (
    <div>
      <p data-testid="lang">{lang}</p>
      <p data-testid="greeting">{t('shell.greeting', { email: 'a@example.test' })}</p>
      <p data-testid="known">{errorText('invalid_credentials')}</p>
      <p data-testid="unknown">{errorText('something_new')}</p>
      <p data-testid="missing">{errorText(undefined)}</p>
    </div>
  );
}

function setBrowserLanguage(value: string) {
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(value);
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.lang = '';
});

describe('language choice', () => {
  it.each([
    [null, 'vi-VN', 'vi'],
    [null, 'VI', 'vi'],
    [null, 'en-US', 'en'],
    [null, 'fr-FR', 'en'],
    [null, undefined, 'en'],
    ['en', 'vi-VN', 'en'],
    ['vi', 'en-US', 'vi'],
    ['de', 'vi-VN', 'vi'],
  ] as const)('stored %s with browser %s gives %s', (stored, browser, expected) => {
    expect(detectLanguage(stored, browser)).toBe(expected);
  });

  it('starts in the language of the browser when nothing is remembered', () => {
    setBrowserLanguage('vi-VN');

    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );

    expect(screen.getByTestId('lang')).toHaveTextContent('vi');
    expect(document.documentElement.lang).toBe('vi');
  });

  it('prefers the remembered choice to the browser language', () => {
    setBrowserLanguage('vi-VN');
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en');

    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );

    expect(screen.getByTestId('lang')).toHaveTextContent('en');
  });

  it('switches at once without a reload and remembers the choice, and nothing else', async () => {
    setBrowserLanguage('en-US');
    server.use(signedOut);
    const user = userEvent.setup();
    renderApp('/login');
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();

    await user.click(screen.getByTestId('lang-vi'));

    expect(screen.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
    expect(screen.getByTestId('lang-vi')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('lang-en')).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('vi');
    expect(Object.keys(window.localStorage)).toEqual([LANGUAGE_STORAGE_KEY]);
    expect(document.documentElement.lang).toBe('vi');
  });

  it('opens in the remembered language the next time', async () => {
    setBrowserLanguage('en-US');
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'vi');
    server.use(signedOut);

    renderApp('/login');

    expect(await screen.findByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
  });

  it('still switches for the visit when the browser refuses storage', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage is full');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage is blocked');
    });
    setBrowserLanguage('en-US');
    server.use(signedOut);
    const user = userEvent.setup();
    renderApp('/login');
    expect(await screen.findByRole('heading', { name: 'Admin sign in' })).toBeInTheDocument();

    await user.click(screen.getByTestId('lang-vi'));

    expect(screen.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
  });
});

describe('messages', () => {
  it('has the same keys in both languages and no empty text', () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(vietnamese).sort());
    for (const dictionary of Object.values(dictionaries)) {
      for (const text of Object.values(dictionary)) {
        expect(text.trim()).not.toBe('');
      }
    }
  });

  it('fills values into a text and looks errors up by code, unknown codes getting the generic text', () => {
    setBrowserLanguage('en-US');

    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );

    expect(screen.getByTestId('greeting')).toHaveTextContent('Hello, a@example.test');
    expect(screen.getByTestId('known')).toHaveTextContent('The email or password is not correct.');
    expect(screen.getByTestId('unknown')).toHaveTextContent(
      'Something went wrong. Try again later.',
    );
    expect(screen.getByTestId('missing')).toHaveTextContent(
      'Something went wrong. Try again later.',
    );
  });

  it('refuses to be used outside its provider', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<Probe />)).toThrow('I18nProvider');

    quiet.mockRestore();
  });
});
