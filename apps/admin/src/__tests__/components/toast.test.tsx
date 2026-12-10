import { act, fireEvent, render, screen } from '@testing-library/react';
import { TOAST_MS, ToastProvider, useToast } from '@/components/Toast';
import { I18nProvider } from '@/i18n/I18nProvider';

function Trigger({ text }: { text: string }) {
  const { show } = useToast();
  return (
    <button type="button" onClick={() => show(text)} data-testid="raise">
      raise
    </button>
  );
}

function renderToast(text = 'Đã đăng xuất.') {
  return render(
    <I18nProvider>
      <ToastProvider>
        <Trigger text={text} />
      </ToastProvider>
    </I18nProvider>,
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('ToastProvider', () => {
  it('shows a notice with role status', () => {
    renderToast();
    fireEvent.click(screen.getByTestId('raise'));

    expect(screen.getByRole('status')).toHaveTextContent('Đã đăng xuất.');
  });

  it('goes away by itself after 6 seconds, not before', () => {
    renderToast();
    fireEvent.click(screen.getByTestId('raise'));

    act(() => vi.advanceTimersByTime(TOAST_MS - 1));
    expect(screen.queryByTestId('toast')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
    expect(TOAST_MS).toBe(6000);
  });

  it('shows several notices at once, each with its own timer', () => {
    renderToast();
    fireEvent.click(screen.getByTestId('raise'));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByTestId('raise'));
    expect(screen.getAllByTestId('toast')).toHaveLength(2);

    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
  });

  it('closes with its button, which has a name', () => {
    renderToast();
    fireEvent.click(screen.getByTestId('raise'));

    expect(screen.getByTestId('toast-close')).toHaveAccessibleName();
    fireEvent.click(screen.getByTestId('toast-close'));
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();
  });

  it('closes the newest notice with Escape', () => {
    renderToast();
    fireEvent.click(screen.getByTestId('raise'));
    fireEvent.click(screen.getByTestId('raise'));

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getAllByTestId('toast')).toHaveLength(1);
  });

  it('shows text as text, never as HTML', () => {
    renderToast('<img src=x onerror=alert(1)>');
    fireEvent.click(screen.getByTestId('raise'));

    expect(screen.getByTestId('toast').querySelector('img')).toBeNull();
    expect(screen.getByTestId('toast')).toHaveTextContent('<img src=x onerror=alert(1)>');
  });

  it('needs a provider above the hook', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Trigger text="x" />)).toThrow(/ToastProvider/);
    error.mockRestore();
  });
});
