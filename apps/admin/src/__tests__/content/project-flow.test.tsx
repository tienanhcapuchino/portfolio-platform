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
    renderer: 'camera-db',
    title: loc('Event', 'Sự kiện'),
    actors: [{ key: 'gateway', label: loc('Gateway', 'Cổng') }],
    steps: [
      { actor: 'recorder', title: loc('Seen', 'Thấy'), text: loc('A face.', 'Một mặt.'), log: [] },
      { actor: 'gateway', title: loc('Sent', 'Gửi'), text: loc('It goes.', 'Nó đi.'), log: [] },
    ],
    toggles: [],
    beforeAfter: [],
    staticCaption: loc('Caption', 'Chú thích'),
  };

  it('has the switch off and nothing else for a project without a simulation, and asks to clear it on save', async () => {
    const state = fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    expect(await screen.findByTestId('flow-enabled')).not.toBeChecked();
    expect(screen.queryByTestId('flow-renderer')).toBeNull();
    put(screen.getByTestId('project-place-input'), 'X');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({ clearFlowScenario: true });
    expect(state.bodies.at(-1)).not.toHaveProperty('flowScenario');
  });

  it('starts a simulation with one step, a renderer to choose and a preview that waits for the texts', async () => {
    fakeContent({ projects: [project(1)] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('flow-enabled'));

    expect(screen.getByTestId('flow-renderer')).toBeInTheDocument();
    expect(screen.getAllByTestId('flow-step')).toHaveLength(1);
    expect(screen.getByTestId('flow-preview-none')).toBeInTheDocument();
    expect(screen.getByTestId('flow-actors').querySelectorAll('input')).toHaveLength(5);
  });

  it('shows a stored simulation, previews it with the player of the site and saves a change as the whole scenario', async () => {
    const state = fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    expect(await screen.findByTestId('flow-enabled')).toBeChecked();
    expect(screen.getByTestId('flow-renderer')).toHaveValue('camera-db');
    expect(screen.getAllByTestId('flow-step')).toHaveLength(2);
    expect(
      within(screen.getByTestId('flow-preview')).getByTestId('flow-player'),
    ).toBeInTheDocument();

    put(screen.getAllByTestId('flow-step-title')[1]!, 'Sent on');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    const body = state.bodies.at(-1) as { flowScenario: typeof stored };
    expect(body.flowScenario.renderer).toBe('camera-db');
    expect(body.flowScenario.steps[1]!.title).toEqual({ en: 'Sent on', vi: 'Gửi' });
    expect(body.flowScenario.steps).toHaveLength(2);
    expect(body).not.toHaveProperty('clearFlowScenario');
  });

  it('moves a step up and down, adds and removes steps, and stops at ten', async () => {
    fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await screen.findByTestId('flow-enabled');
    expect(screen.getAllByTestId('flow-step-up')[0]).toBeDisabled();
    await user.click(screen.getAllByTestId('flow-step-down')[0]!);
    expect(screen.getAllByTestId('flow-step-title')[0]).toHaveValue('Sent');

    for (let i = 0; i < 8; i += 1) {
      await user.click(screen.getByTestId('flow-step-add'));
    }
    expect(screen.getAllByTestId('flow-step')).toHaveLength(10);
    expect(screen.queryByTestId('flow-step-add')).toBeNull();

    await user.click(screen.getAllByTestId('flow-step-remove')[9]!);
    expect(screen.getAllByTestId('flow-step')).toHaveLength(9);
  });

  it('keeps at most three log lines per step and lets the owner choose a level', async () => {
    fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await screen.findByTestId('flow-enabled');
    for (let i = 0; i < 3; i += 1) {
      await user.click(screen.getAllByTestId('flow-log-add')[0]!);
    }
    expect(screen.getAllByTestId('flow-log-line')).toHaveLength(3);
    expect(screen.getAllByTestId('flow-log-add')).toHaveLength(1);
    await user.selectOptions(screen.getAllByTestId('flow-log-status')[0]!, 'warn');
    expect(screen.getAllByTestId('flow-log-status')[0]).toHaveValue('warn');
  });

  it('offers the fault switch of the renderer, with the parts it takes down', async () => {
    const state = fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('flow-use-toggle-db-down'));
    expect(screen.getByTestId('flow-affects-db-down-rabbitmq')).toBeChecked();
    await user.click(screen.getByTestId('flow-affects-db-down-postgres'));
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    const body = state.bodies.at(-1) as {
      flowScenario: { toggles: { key: string; affects: string[] }[] };
    };
    expect(body.flowScenario.toggles[0]!.key).toBe('db-down');
    expect(body.flowScenario.toggles[0]!.affects).toEqual(['rabbitmq', 'postgres']);
  });

  it('changes the renderer and keeps only what the new one knows', async () => {
    fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await user.selectOptions(await screen.findByTestId('flow-renderer'), 'conveyor');

    const actors = screen.getAllByTestId('flow-step-actor');
    expect(actors.map((select) => (select as HTMLSelectElement).value)).toEqual(['erp', 'erp']);
    expect(screen.getByTestId('flow-actors').querySelectorAll('input')).toHaveLength(3);
    expect(screen.queryByTestId('flow-use-toggle-db-down')).toBeNull();
    expect(screen.getByTestId('flow-use-toggle-server-down')).toBeInTheDocument();
  });

  it('removes the simulation when the switch is turned off', async () => {
    const state = fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await user.click(await screen.findByTestId('flow-enabled'));
    expect(screen.queryByTestId('flow-renderer')).toBeNull();
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({ clearFlowScenario: true });
  });

  it('adds before and after rows, at most six', async () => {
    fakeContent({ projects: [project(1, { flowScenario: stored })] });
    const user = userEvent.setup();
    renderApp(open());

    await screen.findByTestId('flow-enabled');
    for (let i = 0; i < 6; i += 1) {
      await user.click(screen.getByTestId('flow-ba-add'));
    }
    expect(screen.getAllByTestId('flow-ba-row')).toHaveLength(6);
    expect(screen.queryByTestId('flow-ba-add')).toBeNull();
  });
});
