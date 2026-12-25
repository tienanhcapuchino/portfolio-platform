'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { localeOfPath } from '@/lib/locale-path';

/**
 * Opens the links of `SiteLink` through the router. One listener serves every link of the page. Whatever is not a plain click
 * (another button, a key for a new tab or a download, another target) is left to the browser, and so is a click before the
 * script is there: the link is a real one.
 *
 * It also keeps `<html lang>` right: the root layout writes it for the first page and is not drawn again when the language changes.
 */
export function SiteNavigation() {
  const router = useRouter();
  const locale = localeOfPath(usePathname() ?? '/');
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
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }
      const link = event.target.closest<HTMLAnchorElement>('a[data-nav]');
      const href = link?.getAttribute('href');
      if (!link || !href?.startsWith('/') || (link.target && link.target !== '_self')) {
        return;
      }
      event.preventDefault();
      router.push(href, { scroll: link.dataset.nav !== 'stay' });
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [router]);
  return null;
}
