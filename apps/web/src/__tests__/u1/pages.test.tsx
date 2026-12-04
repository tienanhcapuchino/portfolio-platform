import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotFound from '@/app/not-found';
import HomePage from '@/app/page';
import { profile } from '@/data/profile';
import { getApiStatus, type ApiStatus } from '@/lib/api-status';

const incoming = new Headers();

vi.mock('next/headers', () => ({ headers: async () => incoming }));
vi.mock('@/lib/api-status', () => ({ getApiStatus: vi.fn() }));

const renderHome = async (status: ApiStatus) => {
  vi.mocked(getApiStatus).mockResolvedValue(status);
  return render(await HomePage());
};

describe('home page', () => {
  it('shows the template sections with placeholder content', async () => {
    await renderHome('operational');

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(`Hi, I'm ${profile.name}`);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'About',
      'Work Experience',
      'Education',
      'Skills',
      'Projects',
      'Get in Touch',
    ]);
    expect(screen.getByTestId('contact-email')).toHaveAttribute('href', `mailto:${profile.email}`);
  });

  it.each(['operational', 'unavailable'] as const)(
    'shows only that the API is %s',
    async (status) => {
      const { container } = await renderHome(status);

      const line = screen.getByTestId('api-status');
      expect(line).toHaveTextContent(`API status: ${status}`);
      expect(line.textContent).toBe(`API status: ${status}`);
      expect(line).toHaveAttribute('data-status', status);
      expect(container.innerHTML).not.toMatch(/api:8080|localhost|health\/ready|Error/);
    },
  );

  it('forwards the trace headers of the request to the status call', async () => {
    incoming.set('traceparent', '00-abc-def-01');

    await renderHome('operational');

    expect(getApiStatus).toHaveBeenLastCalledWith({
      traceparent: '00-abc-def-01',
      tracestate: null,
    });
    incoming.delete('traceparent');
  });

  it('opens a work entry on demand', async () => {
    await renderHome('operational');
    const toggle = screen.getByTestId('work-toggle-0');
    const entry = within(toggle.closest('details')!);
    expect(entry.getByText(profile.work[0].description)).not.toBeVisible();

    await userEvent.click(toggle);

    expect(entry.getByText(profile.work[0].description)).toBeVisible();
  });
});

describe('not found page', () => {
  it('explains and links home', () => {
    render(<NotFound />);

    expect(screen.getByRole('heading', { name: 'Page Not Found' })).toBeInTheDocument();
    expect(screen.getByTestId('not-found-home')).toHaveAttribute('href', '/');
  });
});
