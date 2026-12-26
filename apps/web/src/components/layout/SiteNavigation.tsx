'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import { navPending } from '@/components/layout/nav-pending';
import { localeOfPath, stripLocale } from '@/lib/locale-path';

/** The pages already asked for ahead, so a pointer that goes back and forth asks once. One set for each router. */
const prefetched = new WeakMap<object, Set<string>>();

/** The link of the site an event happened on, with its address; anything else is null. */
function siteLinkOf(event: Event): { link: HTMLAnchorElement; href: string } | null {
  if (!(event.target instanceof Element)) {
    return null;
  }
  const link = event.target.closest<HTMLAnchorElement>('a[data-nav]');
  const href = link?.getAttribute('href');
  if (!link || !href?.startsWith('/') || (link.target && link.target !== '_self')) {
    return null;
  }
  return { link, href };
}

const pathOf = (href: string) => stripLocale(href.split(/[?#]/)[0] || '/');

/**
 * Opens the links of `SiteLink` through the router. One listener serves every link of the page. Whatever is not a plain click
 * (another button, a key for a new tab or a download, another target) is left to the browser, and so is a click before the
 * script is there: the link is a real one.
 *
 * A click marks the menu entry at once (`navPending`), and a link the visitor points at or focuses is fetched ahead.
 *
 * It also keeps `<html lang>` right: the root layout writes it for the first page and is not drawn again when the language changes.
 */
export function SiteNavigation() {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const locale = localeOfPath(pathname);
  const [going, startTransition] = useTransition();
  // The page is there: by its address, by the end of the change, or because this listener is drawn again with it.
  useEffect(() => navPending.set(null), [pathname]);
  useEffect(() => {
    if (!going) {
      navPending.set(null);
    }
  }, [going]);
  useEffect(() => () => navPending.set(null), []);
  useEffect(() => {
    const asked = prefetched.get(router) ?? new Set<string>();
    prefetched.set(router, asked);
    const ahead = (event: Event) => {
      const found = siteLinkOf(event);
      const address = found?.href.split('#')[0];
      if (address && !asked.has(address)) {
        asked.add(address);
        router.prefetch(address);
      }
    };
    const kinds = ['pointerenter', 'touchstart', 'focusin'] as const;
    // Captured: `pointerenter` does not rise to the document.
    const options = { capture: true, passive: true };
    kinds.forEach((kind) => document.addEventListener(kind, ahead, options));
    return () => kinds.forEach((kind) => document.removeEventListener(kind, ahead, options));
  }, [router]);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const found = siteLinkOf(event);
      if (!found) {
        return;
      }
      const { link, href } = found;
      event.preventDefault();
      if (pathOf(href) !== pathOf(window.location.pathname)) {
        navPending.set(pathOf(href));
      }
      startTransition(() => router.push(href, { scroll: link.dataset.nav !== 'stay' }));
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [router]);
  return null;
}
