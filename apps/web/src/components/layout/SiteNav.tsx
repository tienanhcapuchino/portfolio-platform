'use client';

import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ProtoIcon, type ProtoIconName } from '@/components/ui/ProtoIcon';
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

export interface BrandLinkProps {
  readonly href: string;
  readonly siteName: string;
  /** The accessible name of the link: the name of the site and where it goes. */
  readonly ariaLabel: string;
  /** The logo image of the site; without it, or when it fails to load, the link shows the mark and the name as text. */
  readonly logo?: BrandLogo | null;
}

export interface NavProps {
  readonly items: readonly NavItem[];
}

function isCurrent(current: string, path: string): boolean {
  return path === '/' ? current === '/' : current === path || current.startsWith(`${path}/`);
}

const ICON_OF: Record<string, ProtoIconName> = {
  home: 'home',
  projects: 'grid',
  cv: 'file',
  contact: 'mail',
};

/** The icon of a tab: the prototype's own drawing; an unknown entry gets none. */
function iconOf(id: string): ReactNode {
  const name = ICON_OF[id];
  return name ? <ProtoIcon name={name} className="tab-icon" /> : null;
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

/** The initials of the last two words of the name ("Tiến Anh" gives TA), for the mark of the brand when there is no logo. */
function markOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = (words.length > 1 ? words.slice(-2) : words.slice(0, 1)).map(
    (word) => Array.from(word)[0] ?? '',
  );
  return letters.join('').toLocaleUpperCase() || '?';
}

/**
 * The brand of the header: the logo the owner chose, or a square mark with the first letter, and the name. A logo that fails
 * to load gives way to the mark and the name as text (BR22.4), so a broken image never shows. In "replaces name" mode the
 * image alone carries the name for assistive technology.
 */
export function BrandLink({ href, siteName, ariaLabel, logo = null }: BrandLinkProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const brand = logo && !logoFailed ? logo : null;
  const replaced = brand?.mode === 'replacesName';
  return (
    <a
      className={['brand', brand ? 'brand--logo' : '', replaced ? 'brand--replaced' : '']
        .filter(Boolean)
        .join(' ')}
      href={href}
      aria-label={ariaLabel}
      data-testid="brand"
    >
      {brand ? (
        <BrandMark
          logo={brand}
          alt={replaced ? siteName : ''}
          onError={() => setLogoFailed(true)}
        />
      ) : (
        <i>{markOf(siteName)}</i>
      )}
      {replaced ? null : <span className="brand-name">{siteName}</span>}
    </a>
  );
}

/** The menu of the header: plain links, with `aria-current` for the page the visitor is on. */
export function MainNav({ items }: NavProps) {
  const pathname = stripLocale(usePathname() ?? '/');
  return (
    <ul className="main-nav-list">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.href}
            aria-current={isCurrent(pathname, item.path) ? 'page' : undefined}
            data-testid={`nav-${item.id}`}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The bar at the bottom of a small screen: an icon and a label for each page. */
export function TabBar({ items }: NavProps) {
  const pathname = stripLocale(usePathname() ?? '/');
  return (
    <ul className="tab-list">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={item.href}
            aria-current={isCurrent(pathname, item.path) ? 'page' : undefined}
            data-testid={`tab-${item.id}`}
          >
            {iconOf(item.id)}
            <span>{item.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
