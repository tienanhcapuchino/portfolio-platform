// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { ProjectSummary } from '@portfolio/api-client';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandPalette } from '@/components/palette/CommandPalette';
import { Toast } from '@/components/ui/Toast';
import { paletteStore } from '@/components/palette/palette-store';

const project = (slug: string, title: string) =>
  ({
    slug,
    title: { en: title, vi: title },
    summary: { en: 's', vi: 's' },
    tags: [],
    metrics: [],
  }) as unknown as ProjectSummary;

const LONG = 'The same first forty two letters of a title, ';
const links = [{ kind: 'email', label: 'Email', url: 'mailto:owner@example.test?subject=Hi' }];
const writeText = vi.fn();
const assign = vi.fn();

async function open(props: Partial<Parameters<typeof CommandPalette>[0]> = {}) {
  render(
    <>
      <CommandPalette
        locale="en"
        projects={[]}
        links={links}
        cv={{ en: true, vi: true }}
        {...props}
      />
      <Toast />
    </>,
  );
  act(() => paletteStore.set(true));
  return screen.findByRole('dialog');
}
const run = (name: string | RegExp) => fireEvent.click(screen.getByRole('option', { name }));

beforeEach(() => {
  writeText.mockReset().mockResolvedValue(undefined);
  assign.mockReset();
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  vi.stubGlobal('location', { pathname: '/projects', search: '', assign });
  document.documentElement.className = 'light';
});

afterEach(() => {
  act(() => paletteStore.set(false));
  vi.unstubAllGlobals();
  document.documentElement.className = '';
});

describe('the commands of the palette (handoff 4.6)', () => {
  it('copies the address of the email, without the scheme, and says so', async () => {
    await open();
    run('Copy email address');
    expect(writeText).toHaveBeenCalledWith('owner@example.test');
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('owner@example.test'));
    expect(screen.getByRole('status')).toHaveTextContent(/^Email address copied/);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the address to copy by hand when the browser refuses', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    await open();
    run('Copy email address');
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        /could not be copied: owner@example\.test/,
      ),
    );
  });

  it('downloads the CV in place and says why when it is refused', async () => {
    const fetched = vi.fn().mockResolvedValue({ status: 429, ok: false });
    vi.stubGlobal('fetch', fetched);
    await open();
    run('Download CV (PDF)');
    expect(fetched.mock.calls[0][0]).toBe('/api/public/cv.pdf?lang=en');
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(/downloaded this too many times/),
    );
    expect(assign).not.toHaveBeenCalled();
  });

  it('offers the other language openly, and no CV command when there is no PDF', async () => {
    await open({ cv: { en: false, vi: true } });
    expect(screen.getByRole('option', { name: /Tiếng Việt version/ })).toBeInTheDocument();
    act(() => paletteStore.set(false));
    cleanup();
    await open({ cv: { en: false, vi: false } });
    expect(screen.queryByRole('option', { name: /CV \(PDF\)|version/ })).toBeNull();
  });

  it('switches the mode and the language without the buttons of the header', async () => {
    await open();
    run('Toggle day / night');
    expect(document.documentElement).toHaveClass('dark');
    act(() => paletteStore.set(true));
    run('Switch language EN / VI');
    expect(assign).toHaveBeenCalledWith('/vi/projects');
  });

  it('keeps apart two projects whose cut titles are the same', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const list = [project('a', `${LONG}one`), project('b', `${LONG}two`)];
    const dialog = await open({
      projects: list,
      links: [
        { kind: 'github', label: 'x', url: 'https://github.com/x' },
        { kind: 'linkedin', label: 'y', url: 'https://www.linkedin.com/y' },
      ],
    });
    run(/^Open 02/);
    expect(assign).toHaveBeenCalledWith('/projects/b');
    expect(within(dialog).queryByText('Copy email address')).toBeNull();
    expect(error.mock.calls.filter(([text]) => /same key/.test(String(text)))).toEqual([]);
    error.mockRestore();
  });
});

describe('the search of the palette', () => {
  it('finds a Vietnamese word typed without its marks', async () => {
    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', 'test-key');
    await open({ locale: 'vi' });
    const input = screen.getByRole('combobox');

    fireEvent.change(input, { target: { value: 'lien he' } });
    expect(screen.getByRole('option', { name: /Liên hệ/ })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'du an' } });
    expect(screen.getAllByRole('option', { name: /Dự án/ }).length).toBeGreaterThan(0);
  });

  it('keeps the whole name of a project', async () => {
    const title = `${LONG}and the rest of it`;
    await open({ projects: [project('a', title)] });

    expect(screen.getByRole('option', { name: new RegExp(`${title}$`) })).toBeInTheDocument();
  });
});

describe('a long name of a project (11a)', () => {
  it.each([
    [
      'nhg-learning-management-cluster',
      'Learning management system for National Healthcare Group (Singapore)',
      'Singapore',
    ],
    ['factory-order-integration-server', 'Factory order integration server (ERP, MES, WMS)', 'WMS'],
  ])('is found by a word at its end and Enter opens %s', async (slug, title, word) => {
    await open({ projects: [project(slug, title)] });
    const box = screen.getByRole('combobox');

    fireEvent.change(box, { target: { value: word } });
    expect(screen.getByRole('option')).toHaveTextContent(title);
    fireEvent.keyDown(box, { key: 'Enter' });

    expect(assign).toHaveBeenCalledWith(`/projects/${slug}`);
  });

  it('wraps instead of being cut at the edge of the box', () => {
    const css = readFileSync(path.resolve('src/app/globals.css'), 'utf8');
    const rule = /\n\.pal li \{([^}]*)\}/.exec(css)?.[1] ?? '';

    expect(rule).toContain('overflow-wrap: anywhere;');
    expect(rule).not.toMatch(/nowrap|ellipsis/);
  });
});
