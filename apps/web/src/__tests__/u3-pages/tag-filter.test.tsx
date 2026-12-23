import { render, screen } from '@testing-library/react';
import { TagFilter } from '@/components/pages/TagFilter';
import { en } from '@/lib/i18n/en';
import { vi as viMessages } from '@/lib/i18n/vi';

describe('TagFilter (FR2.1)', () => {
  it('draws nothing when there are no tags', () => {
    const { container } = render(<TagFilter locale="en" tags={[]} selected={null} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('marks the selected chip and offers the way out', () => {
    render(<TagFilter locale="en" tags={['dotnet', 'sql']} selected="dotnet" />);

    const chip = screen.getByTestId('tag-dotnet');
    expect(chip).toHaveAttribute('aria-current', 'true');
    expect(chip).toHaveAttribute('data-active', 'true');
    expect(chip).toHaveTextContent('dotnet (selected)');
    expect(chip.querySelector('.sr-only')).not.toBeNull();
    expect(screen.getByTestId('tag-sql')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('tag-all')).toHaveTextContent('All');
    expect(screen.getByTestId('tag-all')).toHaveAttribute('data-active', 'false');
  });

  it('leaves the selected chip as a link back to the whole list', () => {
    render(<TagFilter locale="en" tags={['dotnet']} selected="dotnet" />);

    expect(screen.getByTestId('tag-dotnet')).toHaveAttribute('href', '/projects');
    expect(screen.getByTestId('tag-all')).toHaveAttribute('href', '/projects');
  });

  it('marks the All chip, and no tag, when nothing is selected', () => {
    render(<TagFilter locale="en" tags={['dotnet', 'sql']} selected={null} />);

    expect(screen.getByTestId('tag-all')).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('[data-active="true"]')).toHaveLength(1);
    expect(document.querySelector('.sr-only')).toBeNull();
  });

  it('links each chip with an encoded ?tag= and the prefix of the language', () => {
    render(<TagFilter locale="vi" tags={['c# / .net']} selected={null} />);

    expect(screen.getByTestId('tag-c# / .net')).toHaveAttribute(
      'href',
      `/vi/projects?tag=${encodeURIComponent('c# / .net')}`,
    );
    expect(screen.getByRole('navigation')).toHaveAttribute(
      'aria-label',
      viMessages['projects.filter.label'],
    );
  });
});

describe('project.back (FR2.2)', () => {
  it('has the same words in both languages that the spec asks for', () => {
    expect(en['project.back']).toBe('Projects');
    expect(viMessages['project.back']).toBe('Dự án');
  });
});
