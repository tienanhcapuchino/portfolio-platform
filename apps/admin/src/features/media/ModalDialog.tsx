import { useEffect, useRef } from 'react';
import type { KeyboardEvent, ReactNode, SyntheticEvent } from 'react';
import { cn } from '@/lib/cn';

/**
 * The frame of every dialog of the media page: a modal `<dialog>` of the browser (so the focus stays inside and the page
 * behind is inert), named by its title, closed by Escape unless `busy`. The focus goes to the element with
 * `data-autofocus`, else to the first control. The page returns the focus to the button that opened it.
 */
export function ModalDialog({
  titleId,
  title,
  testId,
  role = 'dialog',
  size = 'md',
  busy = false,
  onClose,
  children,
}: {
  titleId: string;
  title: string;
  testId: string;
  role?: 'dialog' | 'alertdialog';
  /** `lg` for the dialogs of the content editors (two columns, a grid of images). */
  size?: 'md' | 'lg';
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) {
      return undefined;
    }
    // jsdom has no showModal; every browser the admin supports has it.
    if (typeof element.showModal === 'function') {
      element.showModal();
    } else {
      element.setAttribute('open', '');
    }
    const target =
      element.querySelector<HTMLElement>('[data-autofocus]') ??
      element.querySelector<HTMLElement>('button, input, textarea');
    target?.focus();
    return () => {
      if (typeof element.close === 'function') {
        element.close();
      }
    };
  }, []);

  function cancel(event: SyntheticEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (!busy) {
      onClose();
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      cancel(event);
    }
  }

  return (
    <dialog
      ref={dialog}
      role={role}
      aria-labelledby={titleId}
      className={cn(
        'm-auto max-h-[90vh] w-[calc(100vw-2rem)] overflow-y-auto rounded-lg border border-border bg-card p-4 text-card-foreground shadow-md backdrop:bg-foreground/40',
        size === 'lg' ? 'max-w-4xl' : 'max-w-md',
      )}
      data-testid={testId}
      onKeyDown={onKeyDown}
      onCancel={cancel}
    >
      <h2 id={titleId} className="text-lg font-semibold">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
