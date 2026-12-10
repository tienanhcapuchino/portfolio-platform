import { useEffect, useState } from 'react';

/** From this width (px) the sidebar is fixed; below it the sidebar is a drawer (BR26.2). */
export const WIDE_MIN_WIDTH = 1024;

export const WIDE_QUERY = `(min-width: ${WIDE_MIN_WIDTH}px)`;

function matches(): boolean {
  // A browser without matchMedia (and the test environment) is treated as wide.
  return typeof window.matchMedia !== 'function' || window.matchMedia(WIDE_QUERY).matches;
}

/** True from 1024 px; it follows the window as it is resized (BR26.2). */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState<boolean>(() => matches());

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia(WIDE_QUERY);
    const onChange = (event: MediaQueryListEvent) => setWide(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return wide;
}
