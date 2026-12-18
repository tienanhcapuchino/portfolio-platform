'use client';

import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { stripLocale } from '@/lib/locale-path';

/** One logo image, with the size the API gave so the page does not shift when it loads (BR22.7). */
export interface BrandLogoImage {
  readonly path: string;
  readonly width: number;
  readonly height: number;
}

/** The logo of the header: the light image, the dark one when there is one (BR22.2), and how it shows (BR22.4). */
export interface BrandLogo {
  readonly light: BrandLogoImage;
  readonly dark: BrandLogoImage | null;
  readonly mode: 'besideName' | 'replacesName';
}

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
  /** The logo image of the site; without it, or when it fails to load, the Home entry shows the name as text. */
  readonly logo?: BrandLogo | null;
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

interface BrandMarkProps {
  readonly logo: BrandLogo;
  readonly alt: string;
  readonly onError: () => void;
}

/**
 * The logo image. With a dark variant both images are in the page and the stylesheet shows the one
 * that fits the colour mode (the visitor's choice or the system's), so no script is needed (BR22.2).
 * `width` and `height` are the real size of the image; the stylesheet sets the height, and the
 * ratio keeps the width, so nothing moves when the image arrives (BR22.7).
 */
function BrandMark({ logo, alt, onError }: BrandMarkProps) {
  const paired = logo.dark !== null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={paired ? 'brand-logo brand-logo-light brand-logo--paired' : 'brand-logo'}
        src={logo.light.path}
        width={logo.light.width}
        height={logo.light.height}
        alt={alt}
        decoding="async"
        onError={onError}
        data-testid="brand-logo"
      />
      {logo.dark ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="brand-logo brand-logo-dark"
          src={logo.dark.path}
          width={logo.dark.width}
          height={logo.dark.height}
          alt={alt}
          decoding="async"
          onError={onError}
          data-testid="brand-logo-dark"
        />
      ) : null}
    </>
  );
}

/**
 * The links of the dock. There is no menu button: the entries are always a plain list of links, so
 * they work without scripts. The client adds `aria-current` for the page the visitor is on, and
 * the one piece of state of the Home entry, the brand link of the site: a logo that fails to load
 * gives way to the name as text (BR22.4), so a broken image never shows.
 */
export function DockNav({ items, siteName, homeAriaLabel, logo = null }: DockNavProps) {
  const pathname = stripLocale(usePathname() ?? '/');
  const [logoFailed, setLogoFailed] = useState(false);
  const brand = logo && !logoFailed ? logo : null;
  return (
    <ul className="dock-list">
      {items.map((item) => {
        const home = item.id === 'home';
        const replaced = home && brand?.mode === 'replacesName';
        const label = home ? siteName : item.label;
        const className = [
          'dock-link',
          home ? 'dock-home' : '',
          home && brand ? 'dock-home--logo' : '',
          replaced ? 'dock-home--replaced' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <li key={item.id}>
            <a
              className={className}
              href={item.href}
              aria-label={home ? homeAriaLabel : undefined}
              aria-current={isCurrent(pathname, item.path) ? 'page' : undefined}
              data-testid={home ? 'brand' : `nav-${item.id}`}
            >
              {home && brand ? (
                <BrandMark
                  logo={brand}
                  // Next to the name the image is decoration; in place of it the image carries the name (BR22.4).
                  alt={replaced ? siteName : ''}
                  onError={() => setLogoFailed(true)}
                />
              ) : (
                iconOf(item.id)
              )}
              {replaced ? null : <span className="dock-label">{label}</span>}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
