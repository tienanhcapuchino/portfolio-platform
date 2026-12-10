// Sets the theme class before the bundle runs, so the page never flashes the wrong theme (BR29.1, NFR3.24).
// The remembered choice wins; otherwise the operating system decides. Same origin as the page.
(function () {
  var root = document.documentElement;
  var theme = null;
  try {
    var stored = window.localStorage.getItem('admin-theme');
    if (stored === 'light' || stored === 'dark') {
      theme = stored;
    }
  } catch {
    // Storage is blocked: fall through to the system choice.
  }
  if (theme === null) {
    theme =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  }
  root.classList.remove('light', 'dark');
  root.classList.add(theme);
})();
