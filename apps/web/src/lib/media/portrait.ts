import { getImageProps } from 'next/image';

const LIBRARY = '/api/public/media/';
/** Just over the 60 px the portrait takes on the page; the optimizer has this width and its double. */
const PORTRAIT_WIDTH = 64;

/** The name of a file of the media library: its id, always WebP (contract C16). */
export function isLibraryFile(name: string): boolean {
  return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$/i.test(name);
}

/** Small copies of a library portrait for screens of density 1 and 2. Any other address has none and is shown as it is. */
export function portraitSrcSet(path: string): string | undefined {
  if (!path.startsWith(LIBRARY) || !isLibraryFile(path.slice(LIBRARY.length))) {
    return undefined;
  }
  return getImageProps({ src: path, alt: '', width: PORTRAIT_WIDTH, height: PORTRAIT_WIDTH }).props
    .srcSet;
}
