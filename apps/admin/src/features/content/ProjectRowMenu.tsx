import { useRef, useState } from 'react';
import type { FocusEvent, KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/i18n/I18nProvider';

export interface RowAction {
  key: string;
  label: string;
  onSelect: () => void;
}

/**
 * The actions of one row (BR14.5): a button that opens a menu; Arrow keys move, Enter picks, Escape closes and gives the
 * focus back to the button, and so does leaving the menu with Tab.
 */
export function ProjectRowMenu({
  title,
  actions,
  testId = 'project-menu',
}: {
  title: string;
  actions: readonly RowAction[];
  testId?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  function items(): HTMLButtonElement[] {
    return [...(root.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])];
  }

  function openMenu() {
    setOpen(true);
    window.setTimeout(() => items()[0]?.focus(), 0);
  }

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) {
      button.current?.focus();
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!open) {
      return;
    }
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      list[(index + step + list.length) % list.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      list[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      list[list.length - 1]?.focus();
    }
  }

  function onBlur(event: FocusEvent) {
    if (open && !root.current?.contains(event.relatedTarget as Node | null)) {
      setOpen(false);
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown} onBlur={onBlur}>
      <Button
        ref={button}
        variant="ghost"
        className="min-h-11"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('content.row.actionsFor', { title })}
        data-testid={`${testId}-button`}
        onClick={() => (open ? close(false) : openMenu())}
      >
        {t('content.row.actions')}
      </Button>
      {open && (
        <ul
          role="menu"
          aria-label={t('content.row.actionsFor', { title })}
          className="absolute right-0 top-full z-10 m-0 mt-1 w-48 list-none rounded-md border border-border bg-card p-1 shadow-md"
          data-testid={`${testId}-list`}
        >
          {actions.map((action) => (
            <li key={action.key} role="none">
              <button
                type="button"
                role="menuitem"
                className="flex min-h-11 w-full items-center rounded px-3 text-left text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
                data-testid={`${testId}-${action.key}`}
                onClick={() => {
                  // The focus goes back to the button first, so a dialog the action opens returns it there.
                  close(true);
                  action.onSelect();
                }}
              >
                {action.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
