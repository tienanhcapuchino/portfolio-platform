/** The one short message at the bottom of the page (the `toast` of the prototype): it shows for 2.6 seconds. */
const SHOWN_MS = 2600;

let message = '';
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

const show = (next: string) => {
  message = next;
  listeners.forEach((listener) => listener());
};

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  message: () => message,
};

export function toast(text: string): void {
  clearTimeout(timer);
  show(text);
  timer = setTimeout(() => show(''), SHOWN_MS);
}
