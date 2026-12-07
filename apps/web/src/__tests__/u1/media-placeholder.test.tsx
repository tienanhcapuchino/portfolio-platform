import { render, screen } from '@testing-library/react';
import { MediaPlaceholder, initialOf } from '@/components/pages/MediaPlaceholder';

describe('initialOf', () => {
  it('takes the first letter of the name in capitals', () => {
    expect(initialOf('tien anh')).toBe('T');
  });

  it('keeps a Vietnamese letter with its marks whole', () => {
    expect(initialOf('Đặng Tiến Anh')).toBe('Đ');
    expect(initialOf('ơn')).toBe('Ơ');
  });

  it('does not cut a character outside the basic plane in half', () => {
    expect(initialOf('𝒜lpha')).toBe('𝒜');
  });

  it('ignores leading spaces', () => {
    expect(initialOf('   minh')).toBe('M');
  });

  it('falls back to the second name when the first is empty or blank', () => {
    expect(initialOf('', 'portfolio')).toBe('P');
    expect(initialOf('   ', 'portfolio')).toBe('P');
    expect(initialOf(undefined, 'portfolio')).toBe('P');
    expect(initialOf(null, 'portfolio')).toBe('P');
  });

  it('is a question mark when both names are empty', () => {
    expect(initialOf('', '')).toBe('?');
    expect(initialOf(undefined)).toBe('?');
    expect(initialOf('  ', '  ')).toBe('?');
  });
});

describe('MediaPlaceholder', () => {
  it('shows the avatar picture, loaded at once with high priority', () => {
    render(
      <MediaPlaceholder
        variant="avatar"
        name="Tiến Anh"
        image={{ publicPath: '/media/me.jpg', alt: 'Ảnh của Tiến Anh' }}
      />,
    );

    const image = screen.getByTestId('media-image');
    expect(image).toHaveAttribute('src', '/media/me.jpg');
    expect(image).toHaveAttribute('alt', 'Ảnh của Tiến Anh');
    expect(image).toHaveAttribute('loading', 'eager');
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).toHaveAttribute('width', '128');
    expect(image).toHaveAttribute('height', '128');
    expect(screen.queryByTestId('media-placeholder')).toBeNull();
  });

  it('uses the size it is given for the avatar', () => {
    render(
      <MediaPlaceholder
        variant="avatar"
        size={96}
        image={{ publicPath: '/media/me.jpg', alt: '' }}
      />,
    );

    expect(screen.getByTestId('media-image')).toHaveAttribute('width', '96');
    expect(screen.getByTestId('media-image')).toHaveAttribute('height', '96');
  });

  it('shows the first letter in a hidden circle when there is no avatar', () => {
    render(<MediaPlaceholder variant="avatar" name="Tiến Anh" />);

    const circle = screen.getByTestId('media-placeholder');
    expect(circle).toHaveTextContent('T');
    expect(circle).toHaveAttribute('aria-hidden', 'true');
    expect(circle).toHaveClass('media-avatar');
    expect(screen.queryByTestId('media-image')).toBeNull();
  });

  it('takes the letter of the fallback name when the name is empty', () => {
    render(<MediaPlaceholder variant="avatar" name="" fallbackName="Portfolio" />);

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('P');
  });

  it('shows a question mark when there is no name at all', () => {
    render(<MediaPlaceholder variant="avatar" />);

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('?');
  });

  it('treats a null image like a missing one', () => {
    render(<MediaPlaceholder variant="avatar" name="Anh" image={null} />);

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('A');
  });

  it('shows an empty 16:9 frame for a cover without a picture', () => {
    render(<MediaPlaceholder variant="cover" name="ignored" />);

    const frame = screen.getByTestId('media-placeholder');
    expect(frame).toHaveClass('media-cover');
    expect(frame).toHaveAttribute('aria-hidden', 'true');
    expect(frame).toBeEmptyDOMElement();
  });

  it('loads a cover lazily unless it is the first one', () => {
    const image = { publicPath: '/media/c.png', alt: 'c' };
    const { rerender } = render(<MediaPlaceholder variant="cover" image={image} />);
    expect(screen.getByTestId('media-image')).toHaveAttribute('loading', 'lazy');
    expect(screen.getByTestId('media-image')).toHaveAttribute('width', '640');
    expect(screen.getByTestId('media-image')).toHaveAttribute('height', '360');

    rerender(<MediaPlaceholder variant="cover" image={image} priority />);
    expect(screen.getByTestId('media-image')).toHaveAttribute('loading', 'eager');
  });
});
