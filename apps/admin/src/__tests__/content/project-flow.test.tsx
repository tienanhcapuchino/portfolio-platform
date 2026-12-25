import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from '../support/render';
import { fakeContent, fakePreview, loc, project, uuid } from './fakeContent';

beforeEach(() => {
  fakePreview();
});

const open = (index = 1) => `/projects/${uuid(100 + index)}`;
const put = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });

describe('how a project is told (U15)', () => {
  it('saves the case title, the lead, the place and the months, and clears the months when emptied', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    put(await screen.findByTestId('project-case-title-input'), 'Why we wrote a broker');
    put(screen.getByTestId('project-case-lead-input'), 'Two sentences.');
    put(screen.getByTestId('project-place-input'), 'Company');
    put(screen.getByTestId('project-period-start'), '2026-03');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({
      caseTitle: { en: 'Why we wrote a broker', vi: null },
      caseLead: { en: 'Two sentences.', vi: null },
      place: { en: 'Company', vi: null },
      period: { start: '2026-03', end: null },
    });
    await waitFor(() => expect(screen.getByTestId('project-period-start')).toHaveValue('2026-03'));

    put(screen.getByTestId('project-period-start'), '');
    await user.click(screen.getByTestId('project-save'));
    await waitFor(() =>
      expect(state.bodies.at(-1)).toMatchObject({ period: { start: null, end: null } }),
    );
  });

  it('writes the texts of the open language tab only', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    put(await screen.findByTestId('project-place-input'), 'London');
    await user.click(screen.getByTestId('project-tabs-vi'));

    expect(screen.getByTestId('project-place-input')).toHaveValue('');
    put(screen.getByTestId('project-place-input'), 'Luân Đôn');
    await user.click(screen.getByTestId('project-tabs-en'));
    expect(screen.getByTestId('project-place-input')).toHaveValue('London');
  });
});

describe('the flow simulation of a project (U15, AC11)', () => {
  const stored = {
    version: 1,
    renderer: 'systems',
    scene: 'nvr',
    title: loc('Event', 'Sự kiện'),
    note: loc(null, null),
    steps: [
      {
        on: ['a'],
        run: [],
        title: loc('Seen', 'Thấy'),
        text: loc('A face.', 'Một mặt.'),
        log: [{ source: 'a', message: 'seen', status: 'ok', ms: 3 }],
      },
    ],
    beforeAfter: [],
    staticCaption: loc('Caption', 'Chú thích'),
  };

  it('starts a simulation with one step and takes it away when the switch is turned off', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    expect(screen.queryByTestId('flow-group')).toBeNull();
    await user.click(await screen.findByTestId('flow-enabled'));
    expect(screen.getAllByTestId('flow-group').length).toBeGreaterThan(1);
    expect(screen.getByTestId('flow-preview-none')).toBeInTheDocument();

    await user.click(screen.getByTestId('flow-enabled'));
    expect(screen.queryByTestId('flow-group')).toBeNull();
  });

  it('shows the words of a stored simulation and saves a change of one text as the whole scenario', async () => {
    const state = fakeContent({
      projects: [{ ...project(1), flowScenario: stored } as ReturnType<typeof project>],
    });
    const user = userEvent.setup();
    renderApp(open());

    const title = await screen.findByTestId('flow-text-steps.0.title');
    expect(title).toHaveValue('Seen');
    put(title, 'Spotted');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    const sent = state.bodies.at(-1) as { flowScenario: typeof stored };
    expect(sent.flowScenario.steps[0]!.title).toEqual({ en: 'Spotted', vi: 'Thấy' });
    expect(sent.flowScenario.steps[0]!.log[0]).toEqual(stored.steps[0]!.log[0]);
    expect(sent.flowScenario.renderer).toBe('systems');
  });

  it('follows the language tab and edits a log message', async () => {
    fakeContent({
      projects: [{ ...project(1), flowScenario: stored } as ReturnType<typeof project>],
    });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('project-tabs-vi'));
    expect(screen.getByTestId('flow-text-steps.0.title')).toHaveValue('Thấy');
    expect(screen.getByTestId('flow-text-steps.0.log.0.message')).toHaveValue('seen');
  });

  it('takes a scenario typed as JSON only when it is valid', async () => {
    fakeContent({
      projects: [{ ...project(1), flowScenario: stored } as ReturnType<typeof project>],
    });
    renderApp(open());

    const box = await screen.findByTestId('flow-json');
    put(box, '{ not json');
    expect(screen.getByTestId('flow-json-error')).toBeInTheDocument();
    put(box, JSON.stringify({ ...stored, title: loc('Other', 'Khác') }));
    expect(screen.queryByTestId('flow-json-error')).toBeNull();
    expect(within(screen.getByTestId('project-flow')).getByTestId('flow-text-title')).toHaveValue(
      'Other',
    );
  });

  it('turns the switch on for a project that has a simulation', async () => {
    fakeContent({
      projects: [{ ...project(1), flowScenario: stored } as ReturnType<typeof project>],
    });
    renderApp(open());
    expect(await screen.findByTestId('flow-enabled')).toBeChecked();
  });
});
