import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

/** How long a toast stays: 6 seconds, as in the mockup (BR30.1). */
export const TOAST_MS = 6000;

interface ToastItem {
  id: number;
  text: string;
}

export interface Toasts {
  /** Shows a notice at the top right; it goes away by itself after 6 seconds. */
  show: (text: string) => void;
}

const ToastContext = createContext<Toasts | null>(null);

/** One notice; `role="status"` makes a screen reader say it without taking the focus. */
function ToastView({ item, onClose }: { item: ToastItem; onClose: (id: number) => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const timer = window.setTimeout(() => onClose(item.id), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [item.id, onClose]);

  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm text-card-foreground shadow-md"
      data-testid="toast"
    >
      <span className="flex-1">{item.text}</span>
      <button
        type="button"
        className="min-h-6 min-w-6 rounded text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={t('toast.close')}
        data-testid="toast-close"
        onClick={() => onClose(item.id)}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** The place of the notices (BR30.1, BR30.4). Put it above the pages that raise them. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(0);

  const close = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback((text: string) => {
    next.current += 1;
    const id = next.current;
    setItems((current) => [...current, { id, text }]);
  }, []);

  useEffect(() => {
    if (items.length === 0) {
      return undefined;
    }
    // Escape closes the newest notice, for a keyboard user.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setItems((current) => current.slice(0, -1));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [items.length]);

  const value = useMemo<Toasts>(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed right-4 top-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 [&>*]:pointer-events-auto"
        data-testid="toast-region"
      >
        {items.map((item) => (
          <ToastView key={item.id} item={item} onClose={close} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): Toasts {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error('useToast needs a ToastProvider above it.');
  }
  return value;
}
