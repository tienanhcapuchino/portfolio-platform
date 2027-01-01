import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { problem, server, signedIn } from '../support/server';

const CLASSIC = {
  heading: '#424242',
  body: '#000000',
  secondary: '#616161',
  link: '#1976D2',
  divider: '#BDBDBD',
};
const PROFESSIONAL = {
  heading: '#1F3A5F',
  body: '#1A1A1A',
  secondary: '#4A5568',
  link: '#1D4ED8',
  divider: '#1F3A5F',
};

function layout(template: 'classic' | 'professional' = 'classic') {
  return {
    schemaVersion: 1,
    template,
    colors: template === 'classic' ? { ...CLASSIC } : { ...PROFESSIONAL },
    sections: ['summary', 'experience', 'education', 'projects', 'skills'].map((id) => ({
      id,
      visible: true,
    })),
    projectMode: 'auto',
    projectIds: [] as string[],
    includeFreelance: false,
  };
}

type Layout = ReturnType<typeof layout>;

function stateOf(draft: Layout, version: number, publishedVersion = 0) {
  return {
    draft,
    version,
    published: null,
    publishedVersion,
    publishedAt: null,
    canRestore: publishedVersion > 0,
    presets: [layout('classic'), layout('professional')],
    projects: PROJECTS,
  };
}

const pdf = vi.hoisted(() => ({ opened: 0, destroyed: 0, fail: false }));

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {},
  getDocument: () => {
    pdf.opened += 1;
    return {
      promise: pdf.fail
        ? Promise.reject(new Error('worker'))
        : Promise.resolve({
            numPages: 2,
            getPage: async () => ({
              getViewport: () => ({ width: 595, height: 842 }),
              render: () => ({ promise: Promise.resolve() }),
            }),
          }),
      destroy: async () => {
        pdf.destroyed += 1;
      },
    };
  },
}));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '/worker.mjs' }));

const PROJECTS = [1, 2, 3, 4, 5].map((n) => ({
  id: `p${n}`,
  slug: `p${n}`,
  title: `Project ${n}`,
}));

const palette = (
  id: string,
  name: string,
  colors: typeof CLASSIC,
  template: string | null = null,
) => ({ id, name, colors, version: 1, builtin: template !== null, template });

const GRAPHITE = { ...CLASSIC, heading: '#111827' };

const URL_OF = '*/api/admin/cv-layout/:lang';
const PALETTES_URL = '*/api/admin/cv-palettes';

function fakeCv(initial = stateOf(layout(), 0)) {
  const state = {
    stored: { en: initial, vi: stateOf(layout('professional'), 3, 1) } as Record<
      string,
      typeof initial
    >,
    saves: [] as { lang: string; match: string | null; body: Layout }[],
    publishes: [] as { match: string | null; publishedVersion: number }[],
    previews: [] as Layout[],
    invalid: null as { field: string; code: string }[] | null,
    conflict: false,
    preview: 200,
    restores: [] as number[],
    palettes: [
      palette('b1', 'Classic xám', CLASSIC, 'classic'),
      palette('b2', 'Navy công sở', PROFESSIONAL, 'professional'),
      palette('u1', 'Graphite', GRAPHITE),
    ],
    paletteCalls: [] as string[],
  };
  const invalid = () =>
    HttpResponse.json(
      { code: 'validation_failed', status: 422, errors: state.invalid },
      { status: 422, headers: { 'content-type': 'application/problem+json' } },
    );
  server.use(
    signedIn,
    http.get(URL_OF, ({ params }) => HttpResponse.json(state.stored[String(params.lang)])),
    http.put(URL_OF, async ({ request, params }) => {
      const lang = String(params.lang);
      const body = (await request.json()) as Layout;
      state.saves.push({ lang, match: request.headers.get('if-match'), body });
      if (state.invalid) {
        return invalid();
      }
      if (state.conflict) {
        return HttpResponse.json(
          { code: 'version_conflict', status: 409, current: stateOf(layout('professional'), 7) },
          { status: 409, headers: { 'content-type': 'application/problem+json' } },
        );
      }
      state.stored[lang] = stateOf(body, state.stored[lang].version + 1);
      return HttpResponse.json(state.stored[lang]);
    }),
    http.post(`${URL_OF}/publish`, async ({ request, params }) => {
      const body = (await request.json()) as { publishedVersion: number };
      state.publishes.push({ match: request.headers.get('if-match'), ...body });
      const stored = state.stored[String(params.lang)];
      state.stored[String(params.lang)] = stateOf(stored.draft, stored.version, 1);
      return HttpResponse.json(state.stored[String(params.lang)]);
    }),
    http.post(`${URL_OF}/restore`, async ({ request, params }) => {
      const body = (await request.json()) as { publishedVersion: number };
      state.restores.push(body.publishedVersion);
      return HttpResponse.json(state.stored[String(params.lang)]);
    }),
    http.get(PALETTES_URL, () => HttpResponse.json({ items: state.palettes })),
    http.post(PALETTES_URL, async ({ request }) => {
      const body = (await request.json()) as { name: string; colors: typeof CLASSIC };
      state.paletteCalls.push(`create ${body.name} ${body.colors.heading}`);
      state.palettes = [...state.palettes, palette('u2', body.name, body.colors)];
      return HttpResponse.json(state.palettes.at(-1), { status: 201 });
    }),
    http.put(`${PALETTES_URL}/:id`, async ({ request, params }) => {
      const body = (await request.json()) as { name: string; colors: typeof CLASSIC };
      state.paletteCalls.push(
        `update ${String(params.id)} ${request.headers.get('if-match')} ${body.name}`,
      );
      return HttpResponse.json(palette(String(params.id), body.name, body.colors));
    }),
    http.delete(`${PALETTES_URL}/:id`, ({ request, params }) => {
      state.paletteCalls.push(`delete ${String(params.id)} ${request.headers.get('if-match')}`);
      state.palettes = state.palettes.filter((item) => item.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${URL_OF}/preview`, async ({ request }) => {
      state.previews.push((await request.json()) as Layout);
      if (state.preview === 503) {
        return problem(503, 'cv_renderer_busy');
      }
      if (state.preview === 404) {
        return problem(404, 'cv_unavailable');
      }
      return HttpResponse.json({ pdf: btoa('%PDF-1.7'), pageCount: 2, fingerprint: 'a' });
    }),
  );
  return state;
}

let media: ReturnType<typeof installMedia> | null = null;
beforeEach(() => {
  media = installMedia({ wide: true });
  localStorage.clear();
  pdf.opened = 0;
  pdf.destroyed = 0;
  pdf.fail = false;
  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({})) as never;
});
afterEach(() => {
  media?.uninstall();
  vi.restoreAllMocks();
});

async function openPage(initial?: ReturnType<typeof stateOf>) {
  const state = fakeCv(initial);
  const user = userEvent.setup();
  renderApp('/cv-studio');
  await screen.findByTestId('cv-form');
  await screen.findByTestId('cv-palette-use-u1');
  return { state, user };
}

const hex = (name: string) => screen.getByTestId(`cv-colour-${name}`);

async function type(user: ReturnType<typeof userEvent.setup>, name: string, value: string) {
  await user.clear(hex(name));
  await user.type(hex(name), value);
}

describe('the colours of the CV (U12)', () => {
  it('shows the five colours and the template of the draft of each language', async () => {
    const { user } = await openPage();

    for (const [name, value] of Object.entries(CLASSIC)) {
      expect(hex(name)).toHaveValue(value);
      expect(screen.getByTestId(`cv-picker-${name}`)).toHaveValue(value.toLowerCase());
    }
    expect(screen.getByTestId('cv-template-classic')).toBeChecked();

    await user.click(screen.getByTestId('cv-language-vi'));

    await waitFor(() => expect(screen.getByTestId('cv-template-professional')).toBeChecked());
    expect(hex('heading')).toHaveValue(PROFESSIONAL.heading);
  });

  it('saves the whole layout under the version the screen read', async () => {
    const { state, user } = await openPage();

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-save'));

    await waitFor(() => expect(state.saves).toHaveLength(1));
    expect(state.saves[0]).toMatchObject({ lang: 'en', match: '0' });
    expect(state.saves[0].body).toEqual({
      ...layout(),
      colors: { ...CLASSIC, heading: '#000000' },
    });
    await waitFor(() =>
      expect(screen.getByTestId('cv-status')).toHaveAttribute('data-state', 'saved'),
    );
  });

  it('takes the colours of a template when the colours were not changed', async () => {
    const { user } = await openPage();

    await user.click(screen.getByTestId('cv-template-professional'));
    expect(hex('heading')).toHaveValue(PROFESSIONAL.heading);

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-template-classic'));
    await user.click(await screen.findByTestId('cv-template-dialog-keep'));
    expect(hex('heading')).toHaveValue('#000000');
  });

  it('puts an error of a colour under its own field', async () => {
    const { state, user } = await openPage();
    state.invalid = [{ field: 'colors.link', code: 'invalid' }];

    await type(user, 'link', '#000000');
    await user.click(screen.getByTestId('cv-save'));

    expect(await screen.findByTestId('cv-error-link')).toBeInTheDocument();
    expect(hex('link')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByTestId('cv-error-heading')).not.toBeInTheDocument();
  });

  it('offers the stored layout when another save came first', async () => {
    const { state, user } = await openPage();
    state.conflict = true;

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-save'));
    await user.click(await screen.findByTestId('cv-reload'));

    expect(hex('heading')).toHaveValue(PROFESSIONAL.heading);
  });

  it('publishes a saved draft only, after a confirmation', async () => {
    const { state, user } = await openPage();

    expect(screen.getByTestId('cv-publish')).toBeDisabled();
    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-save'));
    await waitFor(() => expect(screen.getByTestId('cv-publish')).toBeEnabled());

    await user.click(screen.getByTestId('cv-publish'));
    expect(state.publishes).toHaveLength(0);
    await user.click(await screen.findByTestId('cv-publish-dialog-confirm'));

    await waitFor(() => expect(state.publishes).toEqual([{ match: '1', publishedVersion: 0 }]));

    await type(user, 'heading', '#111111');
    expect(screen.getByTestId('cv-publish')).toBeDisabled();
  });

  it('downloads the PDF of what is typed, saved or not', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:cv');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { state, user } = await openPage();

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-download'));

    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(state.previews[0].colors.heading).toBe('#000000');
    expect(state.saves).toHaveLength(0);
  });

  it.each([503, 404])('says why there is no PDF (%i)', async (status) => {
    const { state, user } = await openPage();
    state.preview = status;

    await user.click(screen.getByTestId('cv-download'));

    await waitFor(() =>
      expect(screen.getByTestId('cv-status')).toHaveAttribute(
        'data-state',
        status === 503 ? 'busy' : 'unavailable',
      ),
    );
  });

  it('keeps the unsaved draft of each language, also over a reload of the page', async () => {
    const { user } = await openPage();

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-language-vi'));
    await waitFor(() => expect(hex('heading')).toHaveValue(PROFESSIONAL.heading));
    await user.click(screen.getByTestId('cv-language-en'));
    await waitFor(() => expect(hex('heading')).toHaveValue('#000000'));

    cleanup();
    await openPage();
    expect(hex('heading')).toHaveValue('#000000');
    expect(screen.getByTestId('cv-save')).toBeEnabled();
  });

  it('flags a faint colour before anything is sent', async () => {
    const { state, user } = await openPage();

    await type(user, 'heading', '#EEEEEE');

    expect(screen.getByTestId('cv-error-heading')).toBeInTheDocument();
    expect(screen.getByTestId('cv-save')).toBeDisabled();
    expect(screen.getByTestId('cv-publish')).toBeDisabled();
    expect(state.saves).toHaveLength(0);
  });
});

describe('the sections and the projects of the CV (U12)', () => {
  it('moves a section with the keyboard, keeps the focus and says where it went', async () => {
    const { state, user } = await openPage();

    screen.getByTestId('cv-section-up-skills').focus();
    await user.keyboard('{Enter}');

    expect(screen.getByTestId('cv-section-up-skills')).toHaveFocus();
    expect(screen.getByTestId('cv-announce')).toHaveTextContent('4');
    expect(screen.queryByTestId('cv-section-visible-experience')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('cv-section-visible-education'));
    await user.click(screen.getByTestId('cv-freelance'));
    await user.click(screen.getByTestId('cv-save'));

    await waitFor(() => expect(state.saves).toHaveLength(1));
    expect(state.saves[0].body.sections.map((section) => section.id)).toEqual([
      'summary',
      'experience',
      'education',
      'skills',
      'projects',
    ]);
    expect(state.saves[0].body.sections[2].visible).toBe(false);
    expect(state.saves[0].body.includeFreelance).toBe(true);
  });

  it('chooses up to three cases in order, and needs one at least', async () => {
    const { state, user } = await openPage();

    await user.click(screen.getByTestId('cv-mode-manual'));
    expect(screen.getByTestId('cv-error-projects')).toBeInTheDocument();
    expect(screen.getByTestId('cv-save')).toBeDisabled();

    for (const id of ['p4', 'p2', 'p5']) {
      await user.click(screen.getByTestId(`cv-pick-${id}`));
    }
    expect(screen.getByTestId('cv-pick-p1')).toBeDisabled();
    await user.click(screen.getByTestId('cv-project-up-p2'));
    await user.click(screen.getByTestId('cv-save'));

    await waitFor(() => expect(state.saves).toHaveLength(1));
    expect(state.saves[0].body.projectMode).toBe('manual');
    expect(state.saves[0].body.projectIds).toEqual(['p2', 'p4', 'p5']);
  });
});

describe('the colour sets of the CV (U12)', () => {
  it('uses a set, and asks before a template takes the place of chosen colours', async () => {
    const { user } = await openPage();

    await user.click(screen.getByTestId('cv-palette-use-u1'));
    expect(hex('heading')).toHaveValue(GRAPHITE.heading);
    expect(screen.getByTestId('cv-palette-use-u1')).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByTestId('cv-template-professional'));
    await user.click(await screen.findByTestId('cv-template-dialog-keep'));
    expect(hex('heading')).toHaveValue(GRAPHITE.heading);
    expect(screen.getByTestId('cv-template-professional')).toBeChecked();

    await user.click(screen.getByTestId('cv-template-classic'));
    await user.click(await screen.findByTestId('cv-template-dialog-reset'));
    expect(hex('heading')).toHaveValue(CLASSIC.heading);
  });

  it('adds, renames, overwrites and removes a set of the owner, never one of a template', async () => {
    const { state, user } = await openPage();

    expect(screen.queryByTestId('cv-palette-delete-b1')).not.toBeInTheDocument();
    await type(user, 'heading', '#000000');
    await user.type(screen.getByTestId('cv-palette-new'), 'Mine');
    await user.click(screen.getByTestId('cv-palette-add'));
    await screen.findByTestId('cv-palette-use-u2');

    await user.click(screen.getByTestId('cv-palette-rename-u1'));
    const name = screen.getByTestId('cv-palette-name-u1');
    await user.clear(name);
    await user.type(name, 'Dark');
    await user.click(screen.getByTestId('cv-palette-rename-ok-u1'));
    await waitFor(() => expect(state.paletteCalls).toContain('update u1 1 Dark'));

    await user.click(screen.getByTestId('cv-palette-use-u2'));
    await type(user, 'heading', '#222222');
    await user.click(screen.getByTestId('cv-palette-write-u2'));
    await waitFor(() => expect(state.paletteCalls).toContain('update u2 1 Mine'));

    await user.click(screen.getByTestId('cv-palette-delete-u2'));
    await user.click(await screen.findByTestId('cv-delete-dialog-confirm'));
    await waitFor(() => expect(state.paletteCalls).toContain('delete u2 1'));
    expect(state.paletteCalls[0]).toBe('create Mine #000000');
    expect(hex('heading')).toHaveValue('#222222');
  });
});

describe('publish, restore and preview of the CV (U12)', () => {
  it('keeps what is typed while a save is on its way', async () => {
    const { user } = await openPage();
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    server.use(
      http.put(URL_OF, async ({ request }) => {
        const body = (await request.json()) as Layout;
        await held;
        return HttpResponse.json(stateOf(body, 1));
      }),
    );

    await type(user, 'heading', '#000000');
    await user.click(screen.getByTestId('cv-save'));
    await type(user, 'heading', '#222222');
    answer();

    await waitFor(() =>
      expect(screen.getByTestId('cv-status')).toHaveAttribute('data-state', 'dirty'),
    );
    expect(hex('heading')).toHaveValue('#222222');
  });

  it('puts no form inside another', async () => {
    await openPage();

    expect(document.querySelector('form form')).toBeNull();
  });

  it('says that the colour sets could not be read, and reads them again', async () => {
    const state = fakeCv();
    server.use(http.get(PALETTES_URL, () => problem(500, 'internal_error'), { once: true }));
    const user = userEvent.setup();
    renderApp('/cv-studio');

    await user.click(await screen.findByTestId('cv-palette-retry'));

    expect(await screen.findByTestId('cv-palette-use-u1')).toBeInTheDocument();
    expect(state.palettes).toHaveLength(3);
  });

  it('lists what will be published', async () => {
    const { user } = await openPage(stateOf(layout(), 2, 1));

    await user.click(screen.getByTestId('cv-publish'));

    const dialog = await screen.findByTestId('cv-publish-dialog');
    expect(within(dialog).getByText('Classic')).toBeInTheDocument();
    expect(within(dialog).getByText('Classic grey')).toBeInTheDocument();
  });

  it('restores after a confirmation, and only when there is something to restore', async () => {
    const { state, user } = await openPage(stateOf(layout(), 2, 1));

    await user.click(screen.getByTestId('cv-restore'));
    expect(state.restores).toHaveLength(0);
    await user.click(await screen.findByTestId('cv-restore-dialog-confirm'));

    await waitFor(() => expect(state.restores).toEqual([1]));
    cleanup();
    await openPage();
    expect(screen.getByTestId('cv-restore')).toBeDisabled();
  });

  it('draws every page of the preview and sends one request for a run of changes', async () => {
    const { state, user } = await openPage();

    await waitFor(() => expect(screen.getByTestId('cv-pages')).toHaveTextContent('2'), {
      timeout: 5000,
    });
    expect(screen.getAllByTestId('cv-page-canvas')).toHaveLength(2);
    const before = state.previews.length;

    await type(user, 'heading', '#123456');

    await waitFor(() => expect(state.previews.at(-1)?.colors.heading).toBe('#123456'), {
      timeout: 5000,
    });
    expect(state.previews.length).toBe(before + 1);
  });

  it('says so and keeps the download when the preview cannot be drawn', async () => {
    pdf.fail = true;
    await openPage();

    expect(
      await screen.findByTestId('cv-preview-failed', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('cv-download')).toBeEnabled();
  });
});
