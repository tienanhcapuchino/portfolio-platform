import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { PREVIEW_DEBOUNCE_MS, offsetOf } from '@/features/content/MarkdownEditor';
import { previewDocument } from '@/features/content/PreviewFrame';
import { installMedia } from '../support/media';
import { renderApp } from '../support/render';
import { problem, server } from '../support/server';
import { BASE, fakeContent, fakePreview, project, uuid } from './fakeContent';

const open = `/projects/${uuid(101)}`;
const IMAGE = uuid(900);
const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const body = () => screen.getByTestId('project-body-text') as HTMLTextAreaElement;
const frame = () => screen.getByTestId('preview-frame') as HTMLIFrameElement;

function library() {
  server.use(
    http.get(`${BASE}/media`, () =>
      HttpResponse.json({
        items: [
          {
            id: IMAGE,
            fileName: 'chart.png',
            publicPath: `/api/public/media/${IMAGE}.webp`,
            contentType: 'image/webp',
            sizeBytes: 1,
            width: 1,
            height: 1,
            altVi: 'Biểu đồ',
            altEn: 'A "chart" [one]',
            uploadedAt: '2026-12-12T00:00:00Z',
            usageCount: 0,
            usages: [],
          },
        ],
        page: 1,
        pageSize: 24,
        total: 1,
      }),
    ),
  );
}

describe('the Markdown field and its preview', () => {
  it('asks for a preview once after a pause and shows it in a frame that cannot run anything', async () => {
    const calls = fakePreview();
    fakeContent({ projects: [project(1, { body: { en: '', vi: '' } })] });
    renderApp(open);
    await screen.findByTestId('project-body-text');
    expect(screen.getByTestId('project-body-preview-empty')).toHaveTextContent(
      'There is nothing to preview yet.',
    );

    put(body(), 'a');
    put(body(), 'ab');
    put(body(), 'abc');
    await waitFor(() => expect(frame()).toBeInTheDocument(), {
      timeout: PREVIEW_DEBOUNCE_MS + 2500,
    });

    expect(calls).toEqual(['abc']);
    expect(frame().getAttribute('sandbox')).toBe('');
    expect(frame().getAttribute('srcdoc')).toContain('<p>abc</p>');
    expect(frame()).toHaveAccessibleName('Content preview');
  });

  it('lists a problem of the text with its line and column and moves the cursor there', async () => {
    fakePreview();
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);
    await screen.findByTestId('project-body-text');

    put(body(), 'first line\n:::bad\nx\n:::');
    const issue = await screen.findByTestId('project-body-issue', undefined, { timeout: 3000 });

    expect(issue).toHaveTextContent(
      'Line 2, column 1: The component “bad” is not on the list of allowed ones.',
    );
    await user.click(screen.getByTestId('project-body-issue-go'));
    await waitFor(() =>
      expect(body().selectionStart).toBe(offsetOf('first line\n:::bad\nx\n:::', 2, 1)),
    );
    expect(body()).toHaveFocus();
    expect(body()).toHaveAttribute('aria-invalid', 'true');
  });

  it('puts a note, a warning at the cursor on its own line', async () => {
    fakePreview();
    fakeContent({ projects: [project(1, { body: { en: 'Start', vi: 'x' } })] });
    const user = userEvent.setup();
    renderApp(open);
    await screen.findByTestId('project-body-text');

    await user.click(screen.getByTestId('project-body-insert-component'));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    await user.click(screen.getByTestId('project-body-component-note'));
    expect(body().value).toBe('Start\n:::note\nText\n:::\n');

    await user.click(screen.getByTestId('project-body-insert-component'));
    await user.click(screen.getByTestId('project-body-component-warning'));
    expect(body().value).toContain(':::warning\nText\n:::');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes the component menu with Escape', async () => {
    fakePreview();
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('project-body-insert-component'));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('inserts an image of the library as Markdown with its alt text', async () => {
    fakePreview();
    library();
    fakeContent({ projects: [project(1, { body: { en: '', vi: '' } })] });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('project-body-insert-image'));
    expect(
      screen.getByRole('dialog', { name: 'Choose an image from the library' }),
    ).toBeInTheDocument();
    await user.click(await screen.findByTestId('picker-item'));

    expect(body().value).toBe(`![A chart one](/media/${IMAGE})\n`);
    expect(screen.queryByTestId('picker-dialog')).not.toBeInTheDocument();
  });

  it('inserts a figure with the image path and a caption line', async () => {
    fakePreview();
    library();
    fakeContent({ projects: [project(1, { body: { en: '', vi: '' } })] });
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('project-body-insert-component'));
    await user.click(screen.getByTestId('project-body-component-figure'));
    await user.click(await screen.findByTestId('picker-item'));

    expect(body().value).toBe(`:::figure{src="/media/${IMAGE}" alt="A chart one"}\nCaption\n:::\n`);
  });

  it('says the library is empty or cannot be loaded, and closes without inserting', async () => {
    fakePreview();
    fakeContent({ projects: [project(1)] });
    server.use(
      http.get(`${BASE}/media`, () => problem(503, 'storage_unavailable'), { once: true }),
      http.get(`${BASE}/media`, () =>
        HttpResponse.json({ items: [], page: 1, pageSize: 24, total: 0 }),
      ),
    );
    const user = userEvent.setup();
    renderApp(open);

    await user.click(await screen.findByTestId('project-body-insert-image'));
    await user.click(await screen.findByTestId('picker-retry'));
    expect(await screen.findByTestId('picker-empty')).toHaveTextContent(
      'The library has no images yet.',
    );
    const before = body().value;
    await user.click(screen.getByTestId('picker-cancel'));

    expect(body().value).toBe(before);
    expect(screen.getByTestId('project-body-insert-image')).toBeInTheDocument();
    // The dialog gives the focus back to the button that opened it (BR13).
    await waitFor(() => expect(screen.getByTestId('project-body-insert-image')).toHaveFocus());
  });

  it('pauses the preview on 429 and says so', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(http.post(`${BASE}/content/preview`, () => problem(429, 'rate_limited')));
    renderApp(open);
    await screen.findByTestId('project-body-text');

    put(body(), 'more text');

    expect(
      await screen.findByTestId('project-body-preview-problem', undefined, { timeout: 3000 }),
    ).toHaveTextContent('The preview is paused because of too many requests.');
  });

  it('says the text is too large for a preview (413) and that it could not be built (500)', async () => {
    fakeContent({ projects: [project(1)] });
    server.use(
      http.post(`${BASE}/content/preview`, () => problem(413, 'request_too_large'), { once: true }),
    );
    renderApp(open);
    await screen.findByTestId('project-body-text');

    put(body(), 'one');
    expect(
      await screen.findByTestId('project-body-preview-problem', undefined, { timeout: 3000 }),
    ).toHaveTextContent('The text is too large to preview.');

    server.use(http.post(`${BASE}/content/preview`, () => problem(500, 'internal_error')));
    put(body(), 'two');
    await waitFor(
      () =>
        expect(screen.getByTestId('project-body-preview-problem')).toHaveTextContent(
          'could not be built',
        ),
      { timeout: 3000 },
    );
  });

  it('shows the errors of a refused save, from the server, before a new preview answers', async () => {
    fakePreview();
    fakeContent({ projects: [project(1)] });
    server.use(
      http.put(`${BASE}/projects/:id`, () =>
        HttpResponse.json(
          {
            type: 'x',
            title: 'x',
            status: 422,
            code: 'validation_failed',
            traceId: 't',
            errors: [{ field: 'body', code: 'external_image', lang: 'en', line: 3, column: 8 }],
          },
          { status: 422, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    );
    const user = userEvent.setup();
    renderApp(open);
    await user.type(await screen.findByTestId('project-title-input'), '!');

    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('project-body-issue')).toHaveTextContent(
      'Line 3, column 8: Images must come from the library',
    );
  });

  it('shows the text and the preview in two tabs below 1024 px', async () => {
    const media = installMedia({ wide: false });
    fakePreview();
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);
    await screen.findByTestId('project-body-text');

    expect(screen.queryByTestId('project-body-preview')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('project-body-mode-preview'));
    expect(screen.getByTestId('project-body-preview')).toBeInTheDocument();
    expect(screen.queryByTestId('project-body-text')).not.toBeInTheDocument();
    expect(
      await screen.findByTestId('preview-frame', undefined, { timeout: 3000 }),
    ).toBeInTheDocument();
    await user.click(screen.getByTestId('project-body-mode-write'));
    expect(screen.getByTestId('project-body-text')).toBeInTheDocument();
    media.uninstall();
  });

  it('counts the characters of the text against 100,000', async () => {
    fakePreview();
    fakeContent({ projects: [project(1, { body: { en: 'hello', vi: 'x' } })] });
    renderApp(open);

    expect(await screen.findByTestId('project-body-count')).toHaveTextContent(
      '5 / 100,000 characters',
    );
  });
});

describe('the preview document', () => {
  it('points the library images at the API that serves them and nothing else', () => {
    const html = `<p><img alt="x" src="/media/${IMAGE}"><img src="https://example.test/a.png"></p>`;

    const document = previewDocument(html, 'https://api.example.test');

    expect(document).toContain(`src="https://api.example.test/api/public/media/${IMAGE}.webp"`);
    expect(document).toContain('src="https://example.test/a.png"');
    expect(document).not.toContain('<script');
  });

  it('counts a line and a column the way the API does', () => {
    expect(offsetOf('ab\ncd\nef', 1, 1)).toBe(0);
    expect(offsetOf('ab\ncd\nef', 2, 2)).toBe(4);
    expect(offsetOf('ab\ncd\nef', 9, 9)).toBe(8);
  });
});
