import type { ProjectSummary } from '@portfolio/api-client';
import { fireEvent, render, screen } from '@testing-library/react';
import { ProjectCard } from '@/components/pages/ProjectCard';
import { ProjectCover } from '@/components/pages/ProjectCover';

const cover = (vi: string, en: string): NonNullable<ProjectSummary['cover']> => ({
  publicPath: '/api/public/media/00000000-0000-7000-8000-000000000001.webp',
  alt: { vi, en },
});

describe('ProjectCover in a card (BR6.1 to BR6.4)', () => {
  it('shows the cover with the alternative text of the language of the page', () => {
    render(
      <ProjectCover cover={cover('Ảnh bìa', 'Cover')} title="Alpha" locale="vi" variant="card" />,
    );

    const image = screen.getByTestId('media-image');
    expect(image).toHaveAttribute(
      'src',
      '/api/public/media/00000000-0000-7000-8000-000000000001.webp',
    );
    expect(image).toHaveAttribute('alt', 'Ảnh bìa');
    expect(image).toHaveClass('media-cover');
    expect(image).toHaveAttribute('loading', 'lazy');
  });

  it('uses the name of the project when the cover has no text in the language, and never the other language', () => {
    render(
      <ProjectCover cover={cover('', 'Cover')} title="Dự án Alpha" locale="vi" variant="card" />,
    );

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', 'Dự án Alpha');
  });

  it('loads the first cover of a page at once', () => {
    render(
      <ProjectCover cover={cover('a', 'a')} title="Alpha" locale="en" variant="card" priority />,
    );

    expect(screen.getByTestId('media-image')).toHaveAttribute('loading', 'eager');
  });

  it('keeps the slim stand-in of a project without a cover', () => {
    render(<ProjectCover cover={null} title="Alpha" locale="en" variant="card" />);

    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.getByTestId('media-placeholder')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('media-placeholder')).not.toHaveClass('media-cover-failed');
  });

  it('swaps a picture that fails to load for a neutral block that keeps the height of a picture', () => {
    render(<ProjectCover cover={cover('a', 'a')} title="Alpha" locale="en" variant="card" />);

    fireEvent.error(screen.getByTestId('media-image'));

    expect(screen.queryByTestId('media-image')).toBeNull();
    const fallback = screen.getByTestId('project-cover-fallback');
    expect(fallback).toHaveClass('media-cover', 'media-placeholder', 'media-cover-failed');
    expect(fallback).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('ProjectCover on the page of a project', () => {
  it('draws the picture at 16:9 with the name as the fallback text', () => {
    render(<ProjectCover cover={cover('', '')} title="Alpha" locale="en" variant="detail" />);

    const image = screen.getByTestId('project-cover');
    expect(image).toHaveClass('project-cover');
    expect(image).toHaveAttribute('alt', 'Alpha');
    expect(image).toHaveAttribute('width', '960');
    expect(image).toHaveAttribute('height', '540');
  });

  it('draws nothing for a project without a cover, so no gap is left', () => {
    const { container } = render(
      <ProjectCover cover={null} title="Alpha" locale="en" variant="detail" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('shows a neutral block when the picture fails to load', () => {
    render(<ProjectCover cover={cover('a', 'a')} title="Alpha" locale="en" variant="detail" />);

    fireEvent.error(screen.getByTestId('project-cover'));

    expect(screen.getByTestId('project-cover-fallback')).toHaveClass('project-cover');
    expect(screen.queryByTestId('project-cover')).toBeNull();
  });
});

describe('ProjectCard uses the cover', () => {
  const project: ProjectSummary = {
    slug: 'alpha',
    publishedAt: '2026-01-01T00:00:00Z',
    title: { vi: 'Dự án Alpha', en: 'Alpha' },
    summary: { vi: 'Tóm tắt', en: 'Summary' },
    tags: [],
    metrics: [],
    featured: false,
    cover: cover('', ''),
    availableLanguages: ['en', 'vi'],
  };

  it('falls back to the project name for the alternative text', () => {
    render(<ProjectCard project={project} locale="vi" />);

    expect(screen.getByTestId('media-image')).toHaveAttribute('alt', 'Dự án Alpha');
  });

  it('keeps the card without a picture when the project has no cover', () => {
    render(<ProjectCard project={{ ...project, cover: null }} locale="en" />);

    expect(screen.queryByTestId('media-image')).toBeNull();
    expect(screen.getByTestId('media-placeholder')).toBeInTheDocument();
  });
});
