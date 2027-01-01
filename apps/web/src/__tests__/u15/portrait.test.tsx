import { fireEvent, render, screen } from '@testing-library/react';
import { Portrait } from '@/components/pages/Portrait';

const SRC = '/api/public/media/face.webp';
const SRC_SET = '/_next/image?w=96 1x, /_next/image?w=256 2x';
const picture = () => screen.getByTestId('media-image');
const show = (srcSet?: string) =>
  render(<Portrait src={SRC} srcSet={srcSet} alt="Portrait of A" initials="TA" />);

afterEach(() => vi.restoreAllMocks());

describe('the portrait when the picture does not come (REV-01)', () => {
  it('asks once more for the original, without the resized copies', () => {
    show(SRC_SET);
    expect(picture()).toHaveAttribute('srcset', SRC_SET);

    fireEvent.error(picture());

    expect(picture()).not.toHaveAttribute('srcset');
    expect(picture()).toHaveAttribute('src', SRC);
    expect(picture()).toHaveAttribute('alt', 'Portrait of A');
    expect(picture()).toHaveAttribute('width', '128');
    expect(picture()).toHaveAttribute('height', '128');
  });

  it('shows the initials when the original fails too, with no further try', () => {
    show(SRC_SET);

    fireEvent.error(picture());
    fireEvent.error(picture());

    expect(screen.getByTestId('media-placeholder')).toHaveTextContent('TA');
    expect(screen.queryByTestId('media-image')).toBeNull();
  });

  it('shows the initials after one failure when there are no resized copies', () => {
    show();

    fireEvent.error(picture());

    expect(screen.getByTestId('media-placeholder')).toBeInTheDocument();
  });

  it('leaves a picture alone that had loaded before the page was alive', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(128);

    show(SRC_SET);

    expect(picture()).toHaveAttribute('srcset', SRC_SET);
  });

  it('also tries again for a picture that failed before the page was alive', () => {
    vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(0);

    show(SRC_SET);

    expect(picture()).not.toHaveAttribute('srcset');
  });
});
