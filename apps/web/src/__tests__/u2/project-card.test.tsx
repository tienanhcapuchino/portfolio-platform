import type { ProjectSummary } from '@portfolio/api-client';
import { render, screen, within } from '@testing-library/react';
import { ProjectCard } from '@/components/pages/ProjectCard';

const L = (en: string | null, vi: string | null) => ({ en, vi });

const project = (patch: Partial<ProjectSummary> = {}): ProjectSummary => ({
  slug: 'alpha',
  publishedAt: '2026-01-01T00:00:00Z',
  title: L('Alpha', 'Dự án Alpha'),
  summary: L('A summary', 'Tóm tắt'),
  tags: ['dotnet', 'sql'],
  metrics: [{ label: L('RPS', 'RPS'), value: '1200' }],
  featured: true,
  cover: { publicPath: '/media/alpha.png', alt: L('Alpha cover', 'Bìa Alpha') },
  availableLanguages: ['en', 'vi'],
  ...patch,
});

const card = (props: Partial<Parameters<typeof ProjectCard>[0]> = {}, data = project()) => {
  render(<ProjectCard project={data} locale="en" {...props} />);
  return screen.getByTestId('project-card-alpha');
};

describe('ProjectCard cover (FR2.3)', () => {
  it('shows the picture with its address and the alternative text of the language', () => {
    render(<ProjectCard project={project()} locale="vi" />);
    const image = within(screen.getByTestId('project-card-alpha')).getByTestId('media-image');

    expect(image).toHaveAttribute('src', '/media/alpha.png');
    expect(image).toHaveAttribute('alt', 'Bìa Alpha');
  });

  it('loads the picture lazily by default', () => {
    const lazy = card();
    expect(within(lazy).getByTestId('media-image')).toHaveAttribute('loading', 'lazy');
  });

  it('loads the picture at once when the caller asks for priority', () => {
    const eager = card({ priority: true });
    expect(within(eager).getByTestId('media-image')).toHaveAttribute('loading', 'eager');
  });

  it('uses the name of the project when the cover has no alternative text in this language (BR6.3)', () => {
    const view = card({}, project({ cover: { publicPath: '/media/a.png', alt: L(null, null) } }));
    expect(within(view).getByTestId('media-image')).toHaveAttribute('alt', 'Alpha');
  });

  it('shows the 16:9 stand-in when there is no cover, and no image', () => {
    const view = card({}, project({ cover: null }));

    expect(within(view).getByTestId('media-placeholder')).toHaveAttribute('aria-hidden', 'true');
    expect(within(view).queryByTestId('media-image')).toBeNull();
  });
});

describe('ProjectCard content (FR2.3, FR6.1)', () => {
  it('shows the title as a link, the summary, the numbers and every tag', () => {
    const view = card();

    expect(within(view).getByRole('heading', { level: 3 })).toHaveTextContent('Alpha');
    expect(screen.getByTestId('project-link-alpha')).toHaveAttribute('href', '/projects/alpha');
    expect(within(view).getByText('A summary')).toBeInTheDocument();
    expect(within(view).getByText('1200')).toBeInTheDocument();
    expect(
      within(view)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['dotnet', 'sql']);
  });

  it('cuts the numbers to three', () => {
    const many = ['a', 'b', 'c', 'd', 'e'].map((label, index) => ({
      label: L(label, label),
      value: String(index),
    }));
    const view = card({}, project({ metrics: many }));

    expect(view.querySelectorAll('dl.metrics > div')).toHaveLength(3);
  });

  it('keeps every tag, however many', () => {
    const tags = Array.from({ length: 9 }, (_, index) => `tag-${index}`);
    const view = card({}, project({ tags }));

    expect(view.querySelectorAll('ul.tags > li')).toHaveLength(9);
  });

  it('leaves out the summary, the numbers and the tags when there are none', () => {
    const view = card({}, project({ summary: L(null, null), metrics: [], tags: [] }));

    expect(view.querySelector('p')).toBeNull();
    expect(view.querySelector('dl')).toBeNull();
    expect(view.querySelector('ul')).toBeNull();
  });

  it('keeps the order of the DOM: picture, title, summary, numbers, tags', () => {
    const view = card();
    const parts = ['.media-cover', 'h3', 'p', 'dl.metrics', 'ul.tags'].map((selector) =>
      view.querySelector(selector),
    );
    parts.forEach((part) => expect(part).not.toBeNull());
    for (let index = 1; index < parts.length; index += 1) {
      expect(
        parts[index - 1]!.compareDocumentPosition(parts[index]!) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    }
  });

  it('renders nothing when the title does not exist in the language', () => {
    const { container } = render(
      <ProjectCard project={project({ title: L('Alpha', null) })} locale="vi" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps a title of 80 Vietnamese characters in the card', () => {
    const long = 'Hệ thống thanh toán phân tán độ trễ thấp '.repeat(2).trim().slice(0, 80);
    const view = card({}, project({ title: L(long, long) }));

    expect(within(view).getByRole('heading', { level: 3 })).toHaveTextContent(long);
  });
});

describe('ProjectCard reveal (FR5.1)', () => {
  it('takes the reveal class by default', () => {
    expect(card()).toHaveClass('project-card', 'reveal');
  });

  it('has no reveal class when the parent section already has one', () => {
    const view = card({ reveal: false });

    expect(view).toHaveClass('project-card');
    expect(view).not.toHaveClass('reveal');
  });
});
