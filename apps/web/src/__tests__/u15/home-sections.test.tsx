import type { ProfilePage, ProjectSummary } from '@portfolio/api-client';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  ClosingSection,
  ExperienceRoute,
  OffDuty,
  SelectedWork,
  ToolGroups,
} from '@/components/pages/HomeSections';
import { ToolWall, type ToolWallMessages } from '@/components/pages/ToolWall';
import { scenarioFor } from './flow-fixtures';
import { buildToolWall, TOOL_KINDS } from '@/components/pages/tool-wall-data';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

afterEach(() => vi.unstubAllEnvs());

const L = (en: string | null, vi: string | null) => ({ en, vi });

const project = (slug: string, patch: Partial<ProjectSummary> = {}): ProjectSummary => ({
  slug,
  publishedAt: '2026-01-01T00:00:00Z',
  title: L(`Title ${slug}`, `Tiêu đề ${slug}`),
  summary: L(`Summary ${slug}`, `Tóm tắt ${slug}`),
  tags: [],
  metrics: [],
  featured: false,
  cover: null,
  availableLanguages: ['en', 'vi'],
  ...patch,
});

const page = (patch: Partial<ProfilePage> = {}): ProfilePage => ({
  profile: null,
  experiences: [],
  skills: [],
  ...patch,
});

const messages: ToolWallMessages = {
  label: 'A board of {total} tools.',
  one: '{inPlace} of {total} in place. Out: {what}.',
  many: '{inPlace} of {total} in place. Out: {count} tools.',
  none: '{total} of {total} in place. Nothing out.',
  borrow: 'Borrow one',
  giveBack: 'Return it',
  giveAllBack: 'Return all',
  tools: {
    wr: 'a wrench',
    sk: 'a socket',
    sd: 'a screwdriver',
    hx: 'a hex key',
    pl: 'pliers',
    aw: 'an adjustable wrench',
    hm: 'a hammer',
    ml: 'a mallet',
  },
};

describe('the drawing of the tool board (U15, AC7)', () => {
  it('has 30 tools, each with a shadow and a body, and every kind of the list', () => {
    const tools = buildToolWall();

    expect(tools).toHaveLength(30);
    expect(new Set(tools.map((tool) => tool.kind))).toEqual(new Set(TOOL_KINDS));
    expect(tools.map((tool) => tool.index)).toEqual(Array.from({ length: 30 }, (_, i) => i));
    for (const tool of tools) {
      expect(tool.parts.length).toBeGreaterThan(0);
    }
  });

  it('is plain data: the same drawing each time, no random value', () => {
    expect(JSON.stringify(buildToolWall())).toBe(JSON.stringify(buildToolWall()));
  });
});

describe('ToolWall (U15, AC7)', () => {
  it('shows 30 tools with the one out on loan said in a polite live region', () => {
    const { container } = render(<ToolWall messages={messages} />);

    expect(container.querySelectorAll('.tool')).toHaveLength(30);
    expect(container.querySelectorAll('.tool-out')).toHaveLength(1);
    expect(screen.getByRole('img')).toHaveAccessibleName('A board of 30 tools.');
    const caption = screen.getByTestId('wall-caption');
    expect(caption).toHaveAttribute('aria-live', 'polite');
    expect(caption).toHaveTextContent('29 of 30 in place. Out: a wrench.');
  });

  it('borrows one more tool, then says how many are out, and returns them all', () => {
    const { container } = render(<ToolWall messages={messages} />);

    fireEvent.click(screen.getByTestId('wall-borrow'));

    expect(container.querySelectorAll('.tool-out')).toHaveLength(2);
    expect(screen.getByTestId('wall-caption')).toHaveTextContent(
      '28 of 30 in place. Out: 2 tools.',
    );
    expect(screen.getByTestId('wall-return')).toHaveTextContent('Return all');

    fireEvent.click(screen.getByTestId('wall-return'));

    expect(container.querySelectorAll('.tool-out')).toHaveLength(0);
    expect(screen.getByTestId('wall-caption')).toHaveTextContent('30 of 30 in place. Nothing out.');
    expect(screen.queryByTestId('wall-return')).toBeNull();
  });

  it('takes a random tool that is still in place and stops when none is left', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    const { container } = render(<ToolWall messages={messages} />);

    for (let step = 0; step < 29; step += 1) {
      fireEvent.click(screen.getByTestId('wall-borrow'));
    }

    expect(container.querySelectorAll('.tool-out')).toHaveLength(30);
    expect(screen.getByTestId('wall-borrow')).toBeDisabled();
    random.mockRestore();
  });

  it('puts one tool back when it is clicked, and takes it when it is clicked again', () => {
    const { container } = render(<ToolWall messages={messages} />);
    const out = container.querySelector('.tool-out')!;

    fireEvent.click(out);
    expect(container.querySelectorAll('.tool-out')).toHaveLength(0);
    expect(screen.getByTestId('wall-caption')).toHaveTextContent('Nothing out');

    fireEvent.click(out);
    expect(container.querySelectorAll('.tool-out')).toHaveLength(1);
  });

  it('writes no HTML: every tool is made of SVG shapes', () => {
    const { container } = render(<ToolWall messages={messages} />);

    expect(container.querySelector('svg script, svg foreignObject')).toBeNull();
    expect(container.querySelectorAll('svg .tool-body > *').length).toBeGreaterThan(30);
  });
});

describe('SelectedWork (U15, AC7)', () => {
  it('tells the featured projects by the problem and lists the others, with the count of all', () => {
    render(
      <SelectedWork
        locale="en"
        projects={[
          project('a', {
            featured: true,
            caseTitle: L('Why a broker', 'Vì sao broker'),
            caseLead: L('Lead text.', 'Dẫn.'),
          }),
          project('b', {
            place: L('Company', 'Công ty'),
            period: { start: '2026-03', end: null },
          }),
          project('c', { period: { start: '2025-01', end: '2025-06' } }),
        ]}
      />,
    );

    const work = screen.getByTestId('selected-work');
    expect(work).toHaveAttribute('id', 's-work');
    expect(screen.getByRole('heading', { level: 3, name: 'Why a broker' })).toBeInTheDocument();
    expect(screen.getByText('Lead text.')).toBeInTheDocument();
    expect(screen.getByTestId('work-case-link')).toHaveAttribute('href', '/projects/a');
    const also = within(screen.getByTestId('also-built'));
    expect(also.getByText('Title b')).toBeInTheDocument();
    expect(also.getByText('Company')).toBeInTheDocument();
    expect(also.getByText('In service')).toBeInTheDocument();
    expect(also.getByText('since 03/2026')).toBeInTheDocument();
    expect(also.queryAllByText('In service')).toHaveLength(1);
    expect(screen.getByTestId('all-projects')).toHaveTextContent('See all 3 systems');
  });

  it('draws the scenario of a project as a still picture beside its case, else the cover', () => {
    render(
      <SelectedWork
        locale="en"
        projects={[
          project('a', { featured: true, flow: scenarioFor('conveyor') }),
          project('b', {
            featured: true,
            flow: { ...scenarioFor('conveyor'), renderer: 'hologram' },
          }),
        ]}
      />,
    );

    expect(screen.getAllByTestId('flow-still')).toHaveLength(1);
    expect(screen.getAllByTestId('work-case')).toHaveLength(2);
  });

  it('writes in Vietnamese with the prefix of the language', () => {
    render(<SelectedWork locale="vi" projects={[project('a', { featured: true })]} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Việc tiêu biểu');
    expect(screen.getByTestId('work-case-link')).toHaveAttribute('href', '/vi/projects/a');
    expect(screen.getByTestId('all-projects')).toHaveTextContent('Xem cả 1 hệ thống');
  });

  it('shows no block without a project in the language', () => {
    const { container } = render(<SelectedWork locale="vi" projects={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('ExperienceRoute (U15, AC7)', () => {
  const now = new Date(Date.UTC(2026, 11, 22));
  const job = (kind: string, org: string, start: string, end: string | null) => ({
    kind,
    organization: L(org, org),
    role: L(`Role at ${org}`, `Vai trò ${org}`),
    startMonth: start,
    endMonth: end,
    description: L('What I did.', 'Việc tôi làm.'),
    achievements: [L('One', 'Một'), L('Two', 'Hai'), L('Three', 'Ba')],
    hideDates: false,
  });

  it('draws the map as a picture, hidden from screen readers, and the list of roles after it', () => {
    render(
      <ExperienceRoute
        locale="en"
        now={now}
        page={page({
          experiences: [
            job('work', 'AvePoint', '2022-08-01', '2026-03-01'),
            job('freelance', 'Self', '2025-10-01', null),
          ],
        })}
      />,
    );

    const map = screen.getByTestId('route-map');
    expect(map).toHaveAttribute('aria-hidden', 'true');
    expect(map.querySelectorAll('.route-bar')).toHaveLength(2);
    expect(map.querySelector('.route-today')).toHaveTextContent('Today');
    expect(map.querySelector('.route-now')).not.toBeNull();
    expect(screen.getByText('Full-time')).toBeInTheDocument();
    expect(screen.getByText('Freelance')).toBeInTheDocument();
    const roles = screen.getAllByRole('heading', { level: 3 });
    expect(roles.map((role) => role.textContent)).toEqual(['Role at Self', 'Role at AvePoint']);
    expect(screen.getByText('10/2025 – Present')).toBeInTheDocument();
    expect(screen.getByText('08/2022 – 03/2026')).toBeInTheDocument();
  });

  it('shows two achievements and folds the rest into "more"', () => {
    render(
      <ExperienceRoute
        locale="en"
        now={now}
        page={page({ experiences: [job('work', 'A', '2024-01-01', null)] })}
      />,
    );

    expect(screen.getByText('2 more'.replace('2', '1'))).toBeInTheDocument();
    expect(screen.getByText('Three').closest('details')).not.toBeNull();
    expect(screen.getByText('One').closest('details')).toBeNull();
  });

  it('leaves out the dates of an entry that hides them, and has no map without any date', () => {
    render(
      <ExperienceRoute
        locale="en"
        now={now}
        page={page({ experiences: [{ ...job('work', 'A', '2024-01-01', null), hideDates: true }] })}
      />,
    );

    expect(screen.queryByTestId('route-map')).toBeNull();
    expect(screen.queryByText(/Present/)).toBeNull();
    expect(screen.getByText('Role at A')).toBeInTheDocument();
  });

  it('leaves education to the CV, and shows no block without a job', () => {
    const { container } = render(
      <ExperienceRoute
        locale="en"
        now={now}
        page={page({ experiences: [job('education', 'Uni', '2012-09-01', '2016-06-01')] })}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('links the full CV in the language', () => {
    render(
      <ExperienceRoute
        locale="vi"
        now={now}
        page={page({ experiences: [job('work', 'A', '2024-01-01', null)] })}
      />,
    );

    expect(screen.getByRole('link', { name: /CV đầy đủ/ })).toHaveAttribute('href', '/vi/cv');
  });
});

describe('ToolGroups (U15, AC7)', () => {
  const skills = [
    { name: L('C#', 'C#'), group: L('Languages', 'Ngôn ngữ') },
    { name: L('PostgreSQL', 'PostgreSQL'), group: L('Data', 'Dữ liệu') },
    { name: L('Redis', 'Redis'), group: L('Data', 'Dữ liệu') },
  ];

  it('has one row per group, the tools as chips, and the projects that use a tool as its tooltip', () => {
    render(
      <ToolGroups
        locale="en"
        page={page({ skills })}
        projects={[project('a', { tags: ['PostgreSQL'] })]}
      />,
    );

    const groups = screen.getByTestId('skills').querySelectorAll('dl > div');
    expect(groups).toHaveLength(2);
    expect(screen.getByText('Data')).toBeInTheDocument();
    expect(screen.getByText('PostgreSQL')).toHaveAttribute('title', 'Used in: Title a');
    expect(screen.getByText('Redis')).not.toHaveAttribute('title');
  });

  it('shows no block without skills', () => {
    const { container } = render(<ToolGroups locale="en" page={page()} projects={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('OffDuty (U15, AC7)', () => {
  const withHobbies = page({
    profile: {
      fullName: L('A', 'A'),
      headline: L(null, null),
      summary: L(null, null),
      links: [],
      avatar: null,
      hobbies: [
        { icon: 'bike', text: L('Cycling', 'Đạp xe') },
        { icon: 'mountain', text: L('Hills', null) },
      ],
    },
  });

  it('shows the hobbies of the language, each with an icon that has a name', () => {
    render(<OffDuty locale="en" page={withHobbies} />);

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByRole('img', { name: 'Bicycle' })).toBeInTheDocument();
    expect(within(items[1]).getByRole('img', { name: 'Mountain' })).toBeInTheDocument();
    expect(screen.getByText('Cycling')).toBeInTheDocument();
  });

  it('keeps only what the language has, and shows no block when nothing is left', () => {
    const { container, rerender } = render(<OffDuty locale="vi" page={withHobbies} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Xe đạp' })).toBeInTheDocument();

    rerender(<OffDuty locale="en" page={page()} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ClosingSection (U15, AC7)', () => {
  it('uses the title and the sentence of the owner', () => {
    render(<ClosingSection locale="en" availability={null} title="Hire me." text="Write to me." />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Hire me.');
    expect(screen.getByText('Write to me.')).toBeInTheDocument();
  });

  it('falls back to the default text when the owner wrote none, or only blanks', () => {
    render(<ClosingSection locale="vi" availability={null} title="  " text={null} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Mượn một kỹ sư.');
    expect(screen.getByText(/Kể tôi nghe hệ thống/)).toBeInTheDocument();
  });

  it('has the contact action only when the feature is on, and the CV link as the second action', () => {
    const { unmount } = render(
      <ClosingSection locale="en" availability={null} title={null} text={null} />,
    );
    expect(screen.queryByTestId('closing-contact')).toBeNull();
    expect(screen.getByTestId('closing-cv')).toHaveClass('button-secondary');
    unmount();

    vi.stubEnv('FEATURE_CONTACT', 'true');
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    render(<ClosingSection locale="vi" availability={null} title={null} text={null} />);
    expect(screen.getByTestId('closing-contact')).toHaveAttribute('href', '/vi/contact');
  });
});
