/**
 * The page a plain click asked for and that is not shown yet (V16.1). The menu marks it at once, and a slow change shows a bar
 * under the header. A language independent path such as `/projects`, or null when nothing is on its way.
 */
let pending: string | null = null;
const listeners = new Set<() => void>();

export const navPending = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => pending,
  set(next: string | null) {
    if (pending === next) {
      return;
    }
    pending = next;
    listeners.forEach((listener) => listener());
  },
};
