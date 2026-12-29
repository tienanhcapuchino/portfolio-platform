// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPaletteButton } from '@/components/palette/CommandPaletteButton';
import { CommandPaletteHost } from '@/components/palette/CommandPaletteHost';
import { early, paletteStore } from '@/components/palette/palette-store';

/* The dialog is held back until the test lets it through, as on a slow network. */
const gate = vi.hoisted(() => {
  let open = () => {};
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open: () => open(), asked: { count: 0 }, broken: { now: false } };
});
vi.mock('@/components/palette/load-dialog', () => {
  const loadDialog = async () => {
    gate.asked.count += 1;
    if (gate.broken.now) {
      throw new Error('the chunk did not arrive');
    }
    await gate.wait;
    return import('@/components/palette/CommandPaletteDialog');
  };
  return { loadDialog, preloadDialog: () => void loadDialog().catch(() => {}) };
});

const messages = new Proxy({}, { get: (_, key) => String(key) }) as never;
const host = () =>
  render(
    <>
      <CommandPaletteButton label="Palette" />
      <CommandPaletteHost
        locale="en"
        messages={messages}
        projects={[{ slug: 'a', title: 'Alpha', href: '/projects/a', tags: ['Kubernetes'] }]}
        pages={[{ label: 'Home', href: '/' }]}
        links={[]}
        email={null}
        cvLang={null}
      />
    </>,
  );
const press = (key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(window, { key, ...init });

afterEach(() => act(() => paletteStore.set(false)));

describe('the palette while its dialog is loading (lot 18)', () => {
  // The order matters: the dialog stays held back until the last test lets it through.
  it('asks for the dialog ahead of time when the button is pointed at or focused', () => {
    vi.stubGlobal('requestIdleCallback', undefined);
    host();
    const before = gate.asked.count;

    fireEvent.pointerEnter(screen.getByTestId('palette-button'));
    fireEvent.focus(screen.getByTestId('palette-button'));

    expect(gate.asked.count).toBe(before + 2);
    vi.unstubAllGlobals();
  });

  it('calls the opening off on Esc', () => {
    host();
    act(() => paletteStore.set(true));
    act(() => void press('Escape'));

    expect(paletteStore.isOpen()).toBe(false);
    expect(early.typed).toBe('');
  });

  it('closes the palette and gives the keys back when the dialog fails to load', async () => {
    gate.broken.now = true;
    host();
    await act(async () => void press('k', { ctrlKey: true }));

    await vi.waitFor(() => expect(paletteStore.isOpen()).toBe(false));
    // `fireEvent` answers false when the page was kept from seeing the key.
    expect(press('a')).toBe(true);
    gate.broken.now = false;
  });

  it('puts what was typed early into the search, and finds a project by its technology', async () => {
    host();
    act(() => void press('k', { ctrlKey: true }));
    for (const key of ['k', 'u', 'b', 'x']) {
      press(key);
    }
    press('Backspace');
    await act(async () => gate.open());

    expect(await screen.findByRole('combobox')).toHaveValue('kub');
    expect(screen.getByRole('option')).toHaveTextContent('openProject');
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'kubernetes' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'nothing here' } });
    expect(screen.queryByRole('option')).toBeNull();
  });
});
