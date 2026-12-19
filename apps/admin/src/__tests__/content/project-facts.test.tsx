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

describe('the facts of a case study', () => {
  it('shows what is stored and sends featured, links, topics, figures and the running system on save', async () => {
    const state = fakeContent({
      projects: [
        project(1, {
          featured: true,
          repositoryUrl: 'https://github.com/example/repo',
          tags: ['dotnet', 'rabbitmq'],
          metrics: [{ label: loc('Users', 'Người dùng'), value: '3,000+', displayOrder: 0 }],
        }),
      ],
    });
    const user = userEvent.setup();
    renderApp(open());

    expect(await screen.findByTestId('project-featured')).toBeChecked();
    expect(screen.getByTestId('project-repository-input')).toHaveValue(
      'https://github.com/example/repo',
    );
    expect(screen.getByTestId('project-tags-input')).toHaveValue('dotnet, rabbitmq');
    expect(screen.getAllByTestId('project-metric-row')).toHaveLength(1);

    await user.click(screen.getByTestId('project-metric-add'));
    const rows = screen.getAllByTestId('project-metric-row');
    expect(rows).toHaveLength(2);
    const second = within(rows[1]!);
    put(second.getByLabelText('Label (English)'), 'Tenants');
    put(second.getByLabelText('Label (Tiếng Việt)'), 'Khách hàng');
    put(second.getByTestId('project-metric-value'), '10+');
    put(screen.getByTestId('project-tags-input'), 'dotnet, rabbitmq, redis');
    put(screen.getByTestId('project-demo-input'), 'https://demo.example.com');
    put(screen.getByTestId('project-system-scale'), 'About 3,000 concurrent users');
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({
      featured: true,
      repositoryUrl: 'https://github.com/example/repo',
      demoUrl: 'https://demo.example.com',
      tags: ['dotnet', 'rabbitmq', 'redis'],
      metrics: [
        { label: { en: 'Users', vi: 'Người dùng' }, value: '3,000+', displayOrder: 0 },
        { label: { en: 'Tenants', vi: 'Khách hàng' }, value: '10+', displayOrder: 1 },
      ],
      productionSystem: { scale: { en: 'About 3,000 concurrent users', vi: null } },
    });
  });

  it('clears a link by sending it empty, and leaves out a figure row that is blank', async () => {
    const state = fakeContent({
      projects: [project(1, { demoUrl: 'https://old.example.com' })],
    });
    const user = userEvent.setup();
    renderApp(open());

    put(await screen.findByTestId('project-demo-input'), '');
    await user.click(screen.getByTestId('project-metric-add'));
    await user.click(screen.getByTestId('project-save'));

    await waitFor(() => expect(state.calls).toContain(`update-project ${uuid(101)}`));
    expect(state.bodies.at(-1)).toMatchObject({ demoUrl: '', metrics: [] });
  });
});
