'use client';

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { early, paletteStore } from '@/components/palette/palette-store';
import { toast } from '@/components/ui/toast-store';
import type { Locale } from '@/lib/config';
import { downloadCv } from '@/lib/cv-download';
import { pathInOtherLanguage } from '@/lib/locale-path';
import { toggleMode } from '@/lib/theme-mode';

export interface PaletteMessages {
  readonly label: string;
  readonly placeholder: string;
  readonly search: string;
  readonly hint: string;
  readonly empty: string;
  readonly openProject: string;
  readonly downloadCv: string;
  readonly cvLoading: string;
  readonly cvRateLimited: string;
  readonly cvUnavailable: string;
  readonly cvError: string;
  readonly copyEmail: string;
  readonly emailCopied: string;
  readonly emailNotCopied: string;
  readonly toggleTheme: string;
  readonly switchLanguage: string;
}

export interface PaletteProject {
  readonly slug: string;
  readonly title: string;
  readonly href: string;
  readonly tags: readonly string[];
}

interface Command {
  /** The address it opens, or the name of what it does: two labels can be the same, two ids cannot. */
  readonly id: string;
  readonly label: string;
  /** Words that find the command besides those of its label. */
  readonly keywords?: readonly string[];
  readonly run: () => void;
}

export interface CommandPaletteDialogProps {
  readonly locale: Locale;
  readonly messages: PaletteMessages;
  readonly projects: readonly PaletteProject[];
  readonly pages: readonly { readonly label: string; readonly href: string }[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  /** The address the email command copies; null when the profile has none, and there is no command. */
  readonly email: string | null;
  /** The language of the PDF; null when there is no PDF, and there is no command. */
  readonly cvLang: Locale | null;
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

async function saveCv(lang: Locale, messages: PaletteMessages) {
  toast(messages.cvLoading);
  const result = await downloadCv(lang);
  toast(
    {
      done: '',
      'rate-limited': messages.cvRateLimited,
      unavailable: messages.cvUnavailable,
      error: messages.cvError,
    }[result],
  );
}

async function copyEmail(email: string, messages: PaletteMessages) {
  try {
    await navigator.clipboard.writeText(email);
    toast(messages.emailCopied);
  } catch {
    // The browser can refuse (no permission, or a page that is not secure): the address is shown to copy by hand.
    toast(messages.emailNotCopied);
  }
}

/** The words without their marks, so "lien he" finds "Liên hệ". */
const folded = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();

function Panel(props: CommandPaletteDialogProps) {
  const { locale, messages, projects, pages, links, email, cvLang } = props;
  const [query, setQuery] = useState(() => early.typed);
  const [selected, setSelected] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const commands = useMemo<Command[]>(() => {
    const go = (href: string) => () => window.location.assign(href);
    const list: Command[] = pages.map((page) => ({
      id: page.href,
      label: page.label,
      run: go(page.href),
    }));
    projects.forEach((project, index) =>
      list.push({
        id: project.href,
        label: messages.openProject
          .replace('{n}', pad(index + 1))
          .replace('{title}', project.title),
        keywords: project.tags,
        run: go(project.href),
      }),
    );
    if (cvLang) {
      list.push({
        id: 'cv',
        label: messages.downloadCv,
        run: () => void saveCv(cvLang, messages),
      });
    }
    if (email) {
      list.push({
        id: 'email',
        label: messages.copyEmail,
        run: () => void copyEmail(email, messages),
      });
    }
    links.forEach((link) =>
      list.push({
        id: link.href,
        label: link.label,
        run: () => window.open(link.href, '_blank', 'noopener'),
      }),
    );
    list.push({ id: 'theme', label: messages.toggleTheme, run: toggleMode });
    list.push({
      id: 'language',
      label: messages.switchLanguage,
      run: () => {
        const path = pathInOtherLanguage(locale, window.location.pathname);
        go(path.endsWith('/projects') ? path + window.location.search : path)();
      },
    });
    return list;
  }, [locale, pages, projects, links, email, cvLang, messages]);

  const items = useMemo(() => {
    const needle = folded(query.trim());
    return commands.filter((command) =>
      [command.label, ...(command.keywords ?? [])].some((words) => folded(words).includes(needle)),
    );
  }, [commands, query]);
  const current = Math.min(selected, Math.max(items.length - 1, 0));

  // The list scrolls as little as it takes to show the chosen command whole (W4).
  useEffect(() => {
    document.getElementById(`${listId}-${current}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [listId, current, query]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    input.current?.focus();
    early.ready = true;
    return () => {
      early.ready = false;
      opener?.focus?.();
    };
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
                key={command.id}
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
