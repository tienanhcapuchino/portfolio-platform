import { DOCK_SCRIPT } from '@/components/layout/dock-script';

const DOCK_HEIGHT = 72;
const VIEWPORT = 800;
const PAGE = 5000;

interface Registered {
  readonly target: EventTarget;
  readonly type: string;
  readonly listener: EventListenerOrEventListenerObject;
  readonly options: unknown;
}

let registered: Registered[] = [];
let scrollY = 0;
let dock: HTMLElement | null = null;
let footer: HTMLElement | null = null;

function install(): void {
  for (const target of [window, document] as EventTarget[]) {
    const original = target.addEventListener.bind(target);
    vi.spyOn(target, 'addEventListener').mockImplementation((type, listener, options) => {
      registered.push({ target, type, listener: listener as EventListener, options });
      original(type, listener as EventListener, options as AddEventListenerOptions);
    });
  }
}

function define(target: object, name: string, get: () => unknown): void {
  Object.defineProperty(target, name, { configurable: true, get });
}

/** A media query object like the one of the browser, whose `change` the test can fire. */
function motionQuery(initial: boolean) {
  const listeners: (() => void)[] = [];
  const query = {
    matches: initial,
    addEventListener: (_type: string, listener: () => void) => listeners.push(listener),
    change(matches: boolean) {
      query.matches = matches;
      listeners.forEach((listener) => listener());
    },
  };
  return query;
}

function mountDock(): HTMLElement {
  const element = document.createElement('header');
  element.setAttribute('data-testid', 'site-header');
  element.innerHTML = '<a href="/x" id="in-dock">x</a>';
  define(element, 'offsetHeight', () => DOCK_HEIGHT);
  document.body.append(element);
  return element;
}

function run(): void {
  new Function(DOCK_SCRIPT)();
}

/** Runs the script on a page that is already scrolled to `y` (the script starts counting from there). */
function runAt(y: number): void {
  scrollY = y;
  run();
}

function scrollTo(y: number): void {
  scrollY = y;
  window.dispatchEvent(new Event('scroll'));
}

const hidden = () => dock?.hasAttribute('data-hidden') && dock.hasAttribute('inert');

beforeEach(() => {
  registered = [];
  scrollY = 0;
  define(window, 'scrollY', () => scrollY);
  define(window, 'innerHeight', () => VIEWPORT);
  define(document.documentElement, 'scrollHeight', () => PAGE);
  window.matchMedia = vi.fn(() => motionQuery(false)) as unknown as typeof window.matchMedia;
  document.body.innerHTML = '';
  footer = document.createElement('footer');
  footer.setAttribute('data-testid', 'site-footer');
  footer.innerHTML = '<a href="/privacy" id="in-footer">p</a>';
  document.body.append(footer);
  install();
});

afterEach(() => {
  for (const { target, type, listener, options } of registered) {
    target.removeEventListener(type, listener, options as AddEventListenerOptions);
  }
  vi.restoreAllMocks();
  delete (document.documentElement as unknown as Record<string, unknown>).scrollHeight;
  document.body.innerHTML = '';
  dock = null;
});

describe('DOCK_SCRIPT with a dock on the page (FR5.2)', () => {
  beforeEach(() => {
    dock = mountDock();
  });

  it('sets nothing when it runs, and listens to scroll without blocking it', () => {
    run();

    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
    const scroll = registered.find((entry) => entry.type === 'scroll');
    expect(scroll?.options).toEqual({ passive: true });
  });

  it('hides the dock and makes it inert after 8px of scrolling down', () => {
    runAt(200);
    scrollTo(200);
    expect(hidden()).toBe(false);

    scrollTo(208);
    expect(hidden()).toBe(true);
  });

  it('adds up small steps in the same direction', () => {
    runAt(200);
    scrollTo(205);
    expect(hidden()).toBe(false);

    scrollTo(210);
    expect(hidden()).toBe(true);
  });

  it('shows the dock again after 8px of scrolling up', () => {
    run();
    scrollTo(200);
    scrollTo(300);
    expect(hidden()).toBe(true);

    scrollTo(295);
    expect(hidden()).toBe(true);
    scrollTo(290);
    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
  });

  it('starts counting again when the direction changes', () => {
    runAt(200);
    scrollTo(206);
    scrollTo(203);
    scrollTo(209);

    expect(hidden()).toBe(false);
    scrollTo(212);
    expect(hidden()).toBe(true);
  });

  it('ignores a scroll event that did not move the page', () => {
    runAt(200);
    scrollTo(200);
    scrollTo(200);

    expect(hidden()).toBe(false);
  });

  it('never hides near the top, and shows a hidden dock when the top is reached', () => {
    run();
    scrollTo(DOCK_HEIGHT - 1);
    scrollTo(DOCK_HEIGHT - 20);
    expect(dock).not.toHaveAttribute('data-hidden');

    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);
    scrollTo(10);
    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('shows a hidden dock at the end of the page, with 2px of leeway', () => {
    run();
    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);

    scrollTo(PAGE - VIEWPORT - 2);
    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
  });

  it('does not hide at the end of the page, on the bounce back of a phone', () => {
    run();
    scrollTo(PAGE - VIEWPORT - 50);
    scrollTo(PAGE - VIEWPORT - 1);

    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('shows a hidden dock when the focus moves into it', () => {
    run();
    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);

    dock
      ?.querySelector<HTMLElement>('#in-dock')
      ?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
  });

  it('shows a hidden dock when the focus moves onto the footer', () => {
    run();
    scrollTo(300);
    scrollTo(400);

    footer
      ?.querySelector<HTMLElement>('#in-footer')
      ?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('keeps a hidden dock hidden when the focus moves anywhere else', () => {
    run();
    const other = document.createElement('button');
    document.body.append(other);
    scrollTo(300);
    scrollTo(400);

    other.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));

    expect(hidden()).toBe(true);
  });

  it('does not hide the dock while the focus is inside it', () => {
    run();
    dock?.querySelector<HTMLElement>('#in-dock')?.focus();
    scrollTo(300);
    scrollTo(400);

    expect(dock).not.toHaveAttribute('data-hidden');
  });
});

describe('DOCK_SCRIPT and reduced motion (FR5.2)', () => {
  beforeEach(() => {
    dock = mountDock();
  });

  it('never hides the dock when the visitor asks for less motion', () => {
    window.matchMedia = vi.fn(() => motionQuery(true)) as unknown as typeof window.matchMedia;
    run();
    scrollTo(300);
    scrollTo(500);

    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
  });

  it('shows a hidden dock when the setting changes while the page is open', () => {
    const query = motionQuery(false);
    window.matchMedia = vi.fn(() => query) as unknown as typeof window.matchMedia;
    run();
    scrollTo(300);
    scrollTo(500);
    expect(hidden()).toBe(true);

    query.change(true);

    expect(dock).not.toHaveAttribute('data-hidden');
    expect(dock).not.toHaveAttribute('inert');
  });

  it('shows a hidden dock on the next scroll when the setting changed without an event', () => {
    const query = motionQuery(false);
    window.matchMedia = vi.fn(() => query) as unknown as typeof window.matchMedia;
    run();
    scrollTo(300);
    scrollTo(500);
    query.matches = true;

    scrollTo(600);

    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('does nothing when the setting changes to "no preference"', () => {
    const query = motionQuery(true);
    window.matchMedia = vi.fn(() => query) as unknown as typeof window.matchMedia;
    run();

    query.change(false);

    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('listens with the old API of a browser that only has addListener', () => {
    const listeners: (() => void)[] = [];
    const old = { matches: false, addListener: (listener: () => void) => listeners.push(listener) };
    window.matchMedia = vi.fn(() => old) as unknown as typeof window.matchMedia;
    run();
    scrollTo(300);
    scrollTo(500);
    expect(hidden()).toBe(true);

    old.matches = true;
    listeners.forEach((listener) => listener());

    expect(dock).not.toHaveAttribute('data-hidden');
  });
});

describe('DOCK_SCRIPT looks for the dock when it needs it (FR5.2)', () => {
  it('works with a dock added to the page after the script ran', () => {
    run();
    scrollTo(300);
    scrollTo(400);

    dock = mountDock();
    scrollTo(500);
    scrollTo(600);

    expect(hidden()).toBe(true);
  });

  it('does nothing, and does not throw, when there is no dock', () => {
    run();

    expect(() => {
      scrollTo(300);
      scrollTo(500);
      footer?.querySelector('a')?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      window.matchMedia('(prefers-reduced-motion: reduce)');
    }).not.toThrow();
  });
});

describe('DOCK_SCRIPT without the APIs it uses (NFR7)', () => {
  beforeEach(() => {
    dock = mountDock();
  });

  it('works when matchMedia does not exist', () => {
    Reflect.deleteProperty(window, 'matchMedia');

    expect(run).not.toThrow();
    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);
  });

  it('works when matchMedia throws', () => {
    window.matchMedia = vi.fn(() => {
      throw new Error('blocked');
    }) as unknown as typeof window.matchMedia;

    expect(run).not.toThrow();
    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);
  });

  it('works with a media query that cannot be listened to', () => {
    window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia;

    expect(run).not.toThrow();
    scrollTo(300);
    scrollTo(400);
    expect(hidden()).toBe(true);
  });

  it('survives a page whose scroll position cannot be read', () => {
    define(window, 'scrollY', () => {
      throw new Error('no scroll');
    });

    expect(run).not.toThrow();
    expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
    expect(dock).not.toHaveAttribute('data-hidden');
  });

  it('is a plain string that sets no global name', () => {
    const before = Object.keys(window);

    run();

    expect(typeof DOCK_SCRIPT).toBe('string');
    expect(Object.keys(window).filter((key) => !before.includes(key))).toEqual([]);
  });
});
