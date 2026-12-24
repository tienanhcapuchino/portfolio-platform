export type Mode = 'light' | 'dark';

/** The colour mode the page is shown in: the choice on the root element, or else the one of the system. */
export function currentMode(): Mode {
  const root = document.documentElement;
  if (root.classList.contains('dark')) {
    return 'dark';
  }
  if (root.classList.contains('light')) {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Switches between light and dark and remembers the choice (PS8). The button of the header and the command palette both use it. */
export function toggleMode(): void {
  const next: Mode = currentMode() === 'dark' ? 'light' : 'dark';
  const root = document.documentElement;
  root.classList.remove('light', 'dark');
  root.classList.add(next);
  try {
    localStorage.setItem('theme', next);
  } catch {
    // Storage can be blocked; the choice then lasts until the page is left.
  }
}
