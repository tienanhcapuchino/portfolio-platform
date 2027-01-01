import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { server } from '../support/server';
import { renderApp } from '../support/render';
import { fakeContent, fakePreview, invalidBody, project, uuid } from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const open = `/projects/${uuid(101)}`;
const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

const stored = {
  shortName: { en: 'PC QC', vi: 'PC QC' },
  oneLiner: { en: 'One line', vi: 'Một câu' },
  status: 'live',
  picture: 'qc',
  featuredOrder: 2,
  homeCaseOrder: 3,
  caseFigure: 'factory',
  board: { title: 'QC', where: 'Binh Duong' },
  proof: {
    order: 3,
    value: '5,070',
    label: { en: 'computers', vi: 'máy tính' },
    name: { en: 'PC quality check', vi: 'Kiểm PC' },
  },
};

describe('the home page and list part of a project', () => {
  it('sends the whole showcase, so changing the status loses nothing', async () => {
    const state = fakeContent({ projects: [project(1, { showcase: stored })] });
    const user = userEvent.setup();
    renderApp(open);

    await user.selectOptions(await screen.findByTestId('project-status-select'), 'done');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect((state.bodies.at(-1) as { showcase: unknown }).showcase).toEqual({
      ...stored,
      status: 'done',
    });
  });

  it('offers no box for the featured order, and saving keeps the stored one', async () => {
    const state = fakeContent({ projects: [project(1, { showcase: stored })] });
    const user = userEvent.setup();
    renderApp(open);

    await user.selectOptions(await screen.findByTestId('project-case-order-select'), '1');
    expect(screen.queryByTestId('project-featured-order-select')).toBeNull();
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({
      showcase: { featuredOrder: 2, homeCaseOrder: 1 },
    });
  });

  it('writes the short name in the language of the open tab', async () => {
    const state = fakeContent({ projects: [project(1, { showcase: stored })] });
    const user = userEvent.setup();
    renderApp(open);

    put(await screen.findByTestId('project-short-name-input'), 'QC line');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({
      showcase: { shortName: { en: 'QC line', vi: 'PC QC' } },
    });
  });

  it('sends no showcase for a project that has none until something is filled in', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open);

    put(await screen.findByTestId('project-demo-input'), 'https://demo.example.com');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).not.toHaveProperty('showcase');
  });

  it('shows a refused field in this part, with its limit, in the language it is about', async () => {
    fakeContent({ projects: [project(1, { showcase: stored })] });
    server.use(
      http.put('*/api/admin/projects/:id', () =>
        invalidBody([{ field: 'showcase.shortName', code: 'too_long', lang: 'vi' }]),
      ),
    );
    const user = userEvent.setup();
    renderApp(open);

    put(await screen.findByTestId('project-short-name-input'), 'QC line');
    expect(screen.getByTestId('project-save')).toBeEnabled();
    await user.click(screen.getByTestId('project-save'));

    expect(await screen.findByTestId('project-short-name-input-error')).toHaveTextContent('40');
    expect(screen.getByTestId('project-showcase-error')).toBeInTheDocument();
  });
});
