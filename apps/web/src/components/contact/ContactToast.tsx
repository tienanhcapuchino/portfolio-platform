'use client';

import { useEffect } from 'react';

export const SUCCESS_TOAST_MS = 8000;

export interface Toast {
  readonly kind: 'success' | 'error';
  readonly message: string;
  /** About the bot check: it goes away when a token arrives after all. */
  readonly verification?: boolean;
}

/**
 * The one notification of the form. The live region is always in the page so that a new message is
 * read; a success hides itself, an error stays until it is closed or replaced.
 */
export function ContactToast({
  toast,
  closeLabel,
  onClose,
  onExpire,
}: {
  readonly toast: Toast | null;
  readonly closeLabel: string;
  /** The visitor pressed the button. */
  readonly onClose: () => void;
  /** The time of a success is over; it must not move the focus. */
  readonly onExpire: () => void;
}) {
  useEffect(() => {
    if (toast?.kind !== 'success') {
      return;
    }
    const timer = setTimeout(onExpire, SUCCESS_TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast, onExpire]);

  return (
    <div className="contact-toast-region" role="status" aria-live="polite">
      {toast ? (
        <div className="contact-toast" data-kind={toast.kind} data-testid="contact-toast">
          {/* A sign besides the colour. */}
          <span aria-hidden="true">{toast.kind === 'success' ? '✓' : '!'}</span>
          <p data-testid="contact-toast-message">{toast.message}</p>
          <button
            type="button"
            className="contact-toast-close"
            aria-label={closeLabel}
            onClick={onClose}
            data-testid="contact-toast-close"
          >
            <span aria-hidden="true">{'×'}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
