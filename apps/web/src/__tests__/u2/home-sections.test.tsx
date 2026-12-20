import type { ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { render, screen, within } from '@testing-library/react';
import {
  ExperienceTimeline,
  FeaturedProjects,
  Hero,
  MetricsStrip,
  ProductionSystem,
  SkillGroups,
} from '@/components/pages/HomeSections';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => vi.unstubAllEnvs());

const L = (en: string | null, vi: string | null) => ({ en, vi });

const project = (slug: string, patch: Partial<ProjectSummary> = {}): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title: L(`Project ${slug}`, `Dự án ${slug}`),
  summary: L('Summary', 'Tóm tắt'),
  tags: ['dotnet'],
  metrics: [{ label: L('RPS', 'RPS'), value: '1200' }],
  featured: true,
  cover: { publicPath: `/media/${slug}.png`, alt: L('cover', 'bìa') },
  availableLanguages: ['en', 'vi'],
  ...patch,
});

const page = (patch: Partial<ProfilePage> = {}): ProfilePage => ({
  profile: null,
  experiences: [
    {
      kind: 'work',
      organization: L('Acme', 'Acme'),
      role: L('Lead', 'Trưởng nhóm'),
      startMonth: '2020-03',
      endMonth: null,
      description: L('Led the team', 'Dẫn dắt đội'),
      achievements: [L('Cut cost', 'Giảm chi phí')],
      hideDates: false,
    },
  ],
  skills: [
    { name: L('C#', 'C#'), group: L('Backend', 'Hậu cần') },
    { name: L('SQL', 'SQL'), group: L('Backend', 'Hậu cần') },
    { name: L('Docker', 'Docker'), group: L(null, null) },
  ],
  ...patch,
});

describe('MetricsStrip (FR1.2)', () => {
  it('has the reveal class and shows the numbers with a link to their project', () => {
    render(<MetricsStrip locale="en" projects={[project('alpha')]} />);
    const strip = screen.getByTestId('metrics-strip');

    expect(strip).toHaveClass('reveal');
    expect(within(strip).getByText('1200')).toBeInTheDocument();
    expect(within(strip).getByRole('link', { name: 'Project alpha' })).toHaveAttribute(
      'href',
      '/projects/alpha',
    );
    expect(within(strip).getByRole('heading', { level: 2 })).toHaveClass('sr-only');
  });

  it('marks a long figure, such as a date range, so that it is set smaller', () => {
    const range = {
      ...project('alpha'),
      metrics: [{ label: L('Time', 'Thời gian'), value: '05/2026 - 12/2026' }],
    };
    render(<MetricsStrip locale="en" projects={[range]} />);

    const value = within(screen.getByTestId('metrics-strip')).getByText('05/2026 – 12/2026');
    expect(value).toHaveClass('metric-long');
  });

  it('shows no block when there are no numbers', () => {
    const { container } = render(
      <MetricsStrip locale="en" projects={[project('alpha', { metrics: [] })]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('shows no block when no project is featured', () => {
    const { container } = render(
      <MetricsStrip locale="en" projects={[project('alpha', { featured: false })]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('ProductionSystem (FR1.3)', () => {
  it('links the status page when one is configured, https only', () => {
    vi.stubEnv('STATUS_PAGE_URL', 'https://status.example.com');
    const shown = render(<ProductionSystem locale="en" projects={[]} />);
    expect(screen.getByTestId('production-status')).toHaveAttribute(
      'href',
      'https://status.example.com',
    );
    shown.unmount();

    vi.stubEnv('STATUS_PAGE_URL', 'http://status.example.com');
    render(<ProductionSystem locale="en" projects={[]} />);
    expect(screen.queryByTestId('production-status')).toBeNull();
  });

  it('has the reveal class, a decorative dot and the diagram, and invents no uptime figure', () => {
    render(<ProductionSystem locale="en" projects={[]} />);
    const block = screen.getByTestId('production-system');

    expect(block).toHaveClass('reveal');
    expect(block.querySelector('.production-dot')).toHaveAttribute('aria-hidden', 'true');
    expect(within(block).getByRole('img')).toHaveAttribute('aria-label', expect.any(String));
    expect(within(block).queryByTestId('production-status')).toBeNull();
    expect(block).not.toHaveTextContent(/uptime/i);
    for (const name of ['Cloudflare', 'Web', 'API', 'PostgreSQL']) {
      expect(within(block).getByText(name)).toBeInTheDocument();
    }
  });

  it('keeps the dot out of the accessible name of the title', () => {
    render(<ProductionSystem locale="en" projects={[]} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveAccessibleName(
      'This site is a production system',
    );
  });

  it('shows the case study button only when that project exists in the language', () => {
    const { rerender } = render(
      <ProductionSystem locale="en" projects={[project('portfolio-platform')]} />,
    );
    const button = screen.getByTestId('production-case-study');
    expect(button).toHaveClass('button');
    expect(button).toHaveAttribute('href', '/projects/portfolio-platform');

    rerender(<ProductionSystem locale="en" projects={[project('other')]} />);
    expect(screen.queryByTestId('production-case-study')).toBeNull();

    rerender(
      <ProductionSystem
        locale="vi"
        projects={[project('portfolio-platform', { title: L('Only English', null) })]}
      />,
    );
    expect(screen.queryByTestId('production-case-study')).toBeNull();
    expect(screen.getByTestId('production-system')).toBeInTheDocument();
  });

  it('follows the slug of the environment', () => {
    vi.stubEnv('PRODUCTION_CASE_STUDY_SLUG', 'my-study');
    render(<ProductionSystem locale="en" projects={[project('my-study')]} />);

    expect(screen.getByTestId('production-case-study')).toHaveAttribute(
      'href',
      '/projects/my-study',
    );
  });
});

describe('FeaturedProjects (FR1.4, FR5.1)', () => {
  it('has the reveal class while its cards do not, and no card is loaded with priority', () => {
    render(<FeaturedProjects locale="en" projects={[project('alpha'), project('beta')]} />);
    const block = screen.getByTestId('featured-projects');

    expect(block).toHaveClass('reveal');
    for (const slug of ['alpha', 'beta']) {
      const card = within(block).getByTestId(`project-card-${slug}`);
      expect(card).not.toHaveClass('reveal');
      expect(within(card).getByTestId('media-image')).toHaveAttribute('loading', 'lazy');
    }
  });

  it('has a secondary button to every project', () => {
    render(<FeaturedProjects locale="vi" projects={[project('alpha')]} />);
    const all = screen.getByTestId('all-projects');

    expect(all).toHaveClass('button', 'button-secondary');
    expect(all).toHaveAttribute('href', '/vi/projects');
  });

  it('shows no block when nothing is featured', () => {
    const { container } = render(
      <FeaturedProjects locale="en" projects={[project('alpha', { featured: false })]} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('ExperienceTimeline (FR1.5)', () => {
  it('has the reveal class and shows the entry with its lines', () => {
    render(<ExperienceTimeline locale="en" page={page()} />);
    const block = screen.getByTestId('experience');

    expect(block).toHaveClass('reveal');
    expect(block.querySelector('ol.timeline > li')).not.toBeNull();
    expect(within(block).getByRole('heading', { level: 3 })).toHaveTextContent('Lead · Acme');
    expect(within(block).getByText(/Present/)).toBeInTheDocument();
    expect(within(block).getByText('Led the team')).toBeInTheDocument();
    expect(within(block).getByText('Cut cost')).toBeInTheDocument();
  });

  it('leaves out the description and the achievements when there are none', () => {
    const base = page();
    const work = {
      ...base.experiences[0]!,
      description: L(null, null),
      achievements: [],
      hideDates: false,
    };
    render(<ExperienceTimeline locale="en" page={page({ experiences: [work] })} />);
    const item = screen.getByTestId('experience').querySelector('li')!;

    expect(item.querySelector('ul')).toBeNull();
    expect(item.querySelectorAll('p')).toHaveLength(1);
  });

  it('leaves out the period of an entry that hides its dates, and keeps the rest', () => {
    const base = page();
    const hidden = { ...base.experiences[0]!, hideDates: true };
    render(<ExperienceTimeline locale="en" page={page({ experiences: [hidden] })} />);
    const item = screen.getByTestId('experience').querySelector('li')!;

    expect(item).toHaveTextContent('Lead · Acme');
    expect(item).not.toHaveTextContent(/03\/2020|Present/);
    expect(item).toHaveTextContent('Led the team');
    expect(item).toHaveTextContent('Cut cost');
  });

  it('shows no block without work entries', () => {
    const base = page();
    const education = { ...base.experiences[0]!, kind: 'education' as const };
    const { container } = render(
      <ExperienceTimeline locale="en" page={page({ experiences: [education] })} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe('SkillGroups (FR1.6)', () => {
  it('has the reveal class and one small card per group, with a title for a named group', () => {
    render(<SkillGroups locale="en" page={page()} />);
    const block = screen.getByTestId('skills');

    expect(block).toHaveClass('reveal');
    expect(block.querySelectorAll('.skill-group')).toHaveLength(2);
    expect(within(block).getByRole('heading', { level: 3 })).toHaveTextContent('Backend');
    expect(block.querySelectorAll('ul.tags > li')).toHaveLength(3);
  });

  it('has no title for a group without a name', () => {
    render(
      <SkillGroups
        locale="en"
        page={page({ skills: [{ name: L('Docker', 'Docker'), group: L(null, null) }] })}
      />,
    );
    const block = screen.getByTestId('skills');

    expect(block.querySelectorAll('.skill-group')).toHaveLength(1);
    expect(within(block).queryByRole('heading', { level: 3 })).toBeNull();
    expect(within(block).getByText('Docker')).toBeInTheDocument();
  });

  it('shows no block without skills', () => {
    const { container } = render(<SkillGroups locale="en" page={page({ skills: [] })} />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('Hero (FR5.1)', () => {
  it('has no reveal class: it is shown at once', () => {
    render(<Hero locale="en" page={page()} availability={null} siteName="Site" />);

    expect(screen.getByTestId('hero')).not.toHaveClass('reveal');
  });
});
