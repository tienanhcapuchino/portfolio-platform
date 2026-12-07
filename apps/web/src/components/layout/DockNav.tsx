'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { stripLocale } from '@/lib/locale-path';

export interface NavItem {
  readonly id: string;
  /** A language independent path such as `/projects`. */
  readonly path: string;
  /** The address with the language prefix, ready for `href`. */
  readonly href: string;
  readonly label: string;
}

export interface DockNavProps {
  readonly items: readonly NavItem[];
  /** The text of the Home entry; it stays in the page and is hidden by the stylesheet on a narrow screen. */
  readonly siteName: string;
  /** The accessible name of the Home entry: the name of the site and where the link goes. */
  readonly homeAriaLabel: string;
}

function isCurrent(current: string, path: string): boolean {
  return path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`);
}

const ICON = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  className: 'dock-icon',
};

/** Four small icons drawn inline: no icon font and no request (Q2). An unknown entry gets a dot. */
function iconOf(id: string): ReactNode {
  switch (id) {
    case 'home':
      return (
        <svg {...ICON}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M10 21v-6h4v6" />
        </svg>
      );
    case 'projects':
      return (
        <svg {...ICON}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );
    case 'cv':
      return (
        <svg {...ICON}>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5" />
          <path d="M9 13h6M9 17h6" />
        </svg>
      );
    case 'contact':
      return (
        <svg {...ICON}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      );
    default:
      return (
        <svg {...ICON}>
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
  }
}

/**
 * The links of the dock. There is no menu button and no state: the entries are always a plain list
 * of links, so they work without scripts. The only thing the client adds is `aria-current` for the
 * page the visitor is on. The Home entry is the brand link of the site.
 */
export function DockNav({ items, siteName, homeAriaLabel }: DockNavProps) {
  const pathname = stripLocale(usePathname() ?? '/');
  return (
    <ul className="dock-list">
      {items.map((item) => {
        const home = item.id === 'home';
        return (
          <li key={item.id}>
            <a
              className={home ? 'dock-link dock-home' : 'dock-link'}
              href={item.href}
              aria-label={home ? homeAriaLabel : undefined}
              aria-current={isCurrent(pathname, item.path) ? 'page' : undefined}
              data-testid={home ? 'brand' : `nav-${item.id}`}
            >
              {iconOf(item.id)}
              <span className="dock-label">{home ? siteName : item.label}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
