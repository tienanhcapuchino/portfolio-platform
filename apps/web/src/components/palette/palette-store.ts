/** The open state of the command palette, shared by the button in the header and the dialog that loads on first use. */
let open = false;
let everOpened = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

export const paletteStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  isOpen: () => open,
  wasOpened: () => everOpened,
  set(next: boolean) {
    if (open === next) {
      return;
    }
    open = next;
    everOpened = everOpened || next;
    emit();
  },
  toggle() {
    paletteStore.set(!open);
  },
};
