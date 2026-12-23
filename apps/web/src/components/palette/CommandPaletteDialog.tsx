'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { paletteStore } from '@/components/palette/palette-store';
import type { Locale } from '@/lib/config';

export interface PaletteMessages {
  readonly label: string;
  readonly placeholder: string;
  readonly search: string;
  readonly hint: string;
  readonly empty: string;
  readonly openProject: string;
  readonly downloadCv: string;
  readonly toggleTheme: string;
  readonly switchLanguage: string;
}

export interface PaletteProject {
  readonly slug: string;
  readonly title: string;
  readonly href: string;
}

interface Command {
  readonly label: string;
  readonly run: () => void;
}

export interface CommandPaletteDialogProps {
  readonly locale: Locale;
  readonly messages: PaletteMessages;
  readonly projects: readonly PaletteProject[];
  readonly pages: readonly { readonly label: string; readonly href: string }[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly cvHref: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The command palette (prototype v7, handoff 4.6): a dialog with a search box and a list of commands. Ctrl or Cmd with K opens and
 * closes it; the arrows move, Enter runs, Esc closes and gives the focus back to what had it. The list is: the pages, the
 * projects, the CV, the links of the profile that are filled in, the colour mode and the language. It is a `combobox` over a
 * `listbox`; the focus stays in the input and `aria-activedescendant` names the chosen option.
 */
export default function CommandPaletteDialog(props: CommandPaletteDialogProps) {
  const open = useSyncExternalStore(paletteStore.subscribe, paletteStore.isOpen, () => false);
  // The panel mounts each time the palette opens, so the search starts empty and the focus is taken and given back by its life.
  return open ? <Panel {...props} /> : null;
}

function Panel({ messages, projects, pages, links, cvHref }: CommandPaletteDialogProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => () => window.location.assign(href);
    const list: Command[] = pages.map((page) => ({ label: page.label, run: go(page.href) }));
    projects.forEach((project, index) =>
      list.push({
        label: messages.openProject
          .replace('{n}', pad(index + 1))
          .replace('{title}', project.title.slice(0, 42)),
        run: go(project.href),
      }),
    );
    list.push({ label: messages.downloadCv, run: go(cvHref) });
    links.forEach((link) =>
      list.push({ label: link.label, run: () => window.open(link.href, '_blank', 'noopener') }),
    );
    list.push({
      label: messages.toggleTheme,
      run: () => document.querySelector<HTMLButtonElement>('[data-parity="theme-toggle"]')?.click(),
    });
    list.push({
      label: messages.switchLanguage,
      run: () => document.querySelector<HTMLAnchorElement>('.lang-switch')?.click(),
    });
    return list;
  }, [pages, projects, links, cvHref, messages]);

  const items = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return commands.filter((command) => command.label.toLowerCase().includes(needle));
  }, [commands, query]);
  const current = Math.min(selected, Math.max(items.length - 1, 0));

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    input.current?.focus();
    return () => opener?.focus?.();
  }, []);

  const run = (command: Command | undefined) => {
    if (!command) {
      return;
    }
    paletteStore.set(false);
    command.run();
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      paletteStore.set(false);
    } else if (event.key === 'ArrowDown' && items.length > 0) {
      event.preventDefault();
      setSelected((current + 1) % items.length);
    } else if (event.key === 'ArrowUp' && items.length > 0) {
      event.preventDefault();
      setSelected((current + items.length - 1) % items.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(items[current]);
    } else if (event.key === 'Tab') {
      // The only control in the dialog is the input: the focus is held there.
      event.preventDefault();
      input.current?.focus();
    }
  };

  return (
    <div
      className="pal open"
      id="pal"
      role="dialog"
      aria-modal="true"
      aria-label={messages.label}
      data-testid="palette"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          paletteStore.set(false);
        }
      }}
      onKeyDown={onKeyDown}
    >
      <div className="pal-box" data-parity="palette">
        <input
          ref={input}
          id="pal-in"
          data-parity="palette-input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={items.length > 0 ? `${listId}-${current}` : undefined}
          placeholder={messages.placeholder}
          aria-label={messages.search}
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
        />
        <ul id={listId} role="listbox" data-parity="palette-list">
          {items.length === 0 ? (
            <li role="presentation" style={{ cursor: 'default' }}>
              {messages.empty}
            </li>
          ) : (
            items.map((command, index) => (
              <li
                key={command.label}
                role="option"
                id={`${listId}-${index}`}
                aria-selected={index === current}
                onClick={() => run(command)}
              >
                {command.label}
              </li>
            ))
          )}
        </ul>
        <div className="hint" data-parity="palette-hint">
          {messages.hint}
        </div>
      </div>
    </div>
  );
}
