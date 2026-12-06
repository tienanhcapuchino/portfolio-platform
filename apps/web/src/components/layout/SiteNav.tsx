'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { stripLocale } from '@/lib/locale-path';

export interface NavItem {
  readonly id: string;
  /** A language independent path such as `/projects`. */
  readonly path: string;
  /** The address with the language prefix, ready for `href`. */
  readonly href: string;
  readonly label: string;
}

export interface SiteNavProps {
  readonly items: readonly NavItem[];
  readonly navLabel: string;
  readonly menuLabel: string;
  readonly closeLabel: string;
}

const FOCUSABLE = 'a[href], button:not([disabled])';

function isCurrent(current: string, path: string): boolean {
  return path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`);
}

/**
 * The main navigation. Without scripts the links are a plain list in the header; with scripts, on a
 * narrow screen, they sit in a drawer opened by a button (PS8). The drawer closes on Escape, on a
 * click outside it, on a link and on a change of page; while open it holds the focus and the page
 * behind it does not scroll.
 */
export function SiteNav({ items, navLabel, menuLabel, closeLabel }: SiteNavProps) {
  const pathname = stripLocale(usePathname() ?? '/');
  // The drawer is open for the page it was opened on: a change of page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = useCallback(
    (value: boolean | ((current: boolean) => boolean)) => {
      setOpenOn((current) => {
        const next = typeof value === 'function' ? value(current === pathname) : value;
        return next ? pathname : null;
      });
    },
    [pathname],
  );
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  const close = useCallback(
    (returnFocus: boolean) => {
      setOpen(false);
      if (returnFocus) {
        button.current?.focus();
      }
    },
    [setOpen],
  );

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !button.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('mousedown', onPointer);
    };
  }, [open, setOpen]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!open) {
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      const nodes = Array.from(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (button.current) {
        nodes.unshift(button.current);
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  return (
    <div className="site-nav" onKeyDown={onKeyDown}>
      <button
        ref={button}
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls="primary-navigation"
        aria-label={open ? closeLabel : menuLabel}
        onClick={() => setOpen((value) => !value)}
        data-testid="menu-button"
      >
        <span aria-hidden="true">{open ? '✕' : '☰'}</span>
      </button>
      <div ref={panel} id="primary-navigation" className="nav-panel" data-open={open}>
        <nav aria-label={navLabel}>
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={item.href}
                  aria-current={isCurrent(pathname, item.path) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                  data-testid={`nav-${item.id}`}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
