'use client';

import { useCallback, useState } from 'react';

interface PortraitProps {
  readonly src: string;
  readonly srcSet?: string;
  readonly alt: string;
  readonly initials: string;
}

/**
 * The portrait of the hero, with a way back when the picture does not come: a failed resized copy (`/_next/image`) is tried
 * once more as the original file, and when that fails too the initials take its place, as for a profile without a picture.
 */
export function Portrait({ src, srcSet, alt, initials }: PortraitProps) {
  const [failures, setFailures] = useState(0);
  // Without resized copies the first try already was the original.
  const afterFirst = srcSet ? 1 : 2;
  // The page is rendered on the server, so the picture can fail before React listens for `error`.
  const checkEarly = useCallback(
    (image: HTMLImageElement | null) => {
      if (image?.complete && image.naturalWidth === 0) {
        setFailures(afterFirst);
      }
    },
    [afterFirst],
  );

  if (failures >= 2) {
    return (
      <span className="ph" aria-hidden="true" data-testid="media-placeholder">
        {initials}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // A new element for the second try, so that the browser asks again.
      key={failures}
      ref={failures === 0 ? checkEarly : undefined}
      className="w-face"
      src={src}
      srcSet={failures === 0 ? srcSet : undefined}
      alt={alt}
      // With its size given, the box is kept while the picture loads; without it the words of `alt` set the height.
      width={128}
      height={128}
      data-testid="media-image"
      onError={() => setFailures(failures === 0 ? afterFirst : 2)}
    />
  );
}
