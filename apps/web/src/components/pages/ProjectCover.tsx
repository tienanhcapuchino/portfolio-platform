'use client';

import type { ProjectSummary } from '@portfolio/api-client';
import { useEffect, useRef, useState } from 'react';
import { MediaPlaceholder } from '@/components/pages/MediaPlaceholder';
import type { Locale } from '@/lib/config';
import { pick } from '@/lib/content/localized';

export interface ProjectCoverProps {
  /** The cover the API gives, or null for a project without one. */
  readonly cover: ProjectSummary['cover'];
  /** The name of the project: the alternative text when the cover has none in the language of the page. */
  readonly title: string;
  readonly locale: Locale;
  /** `card`: in a card of a list (16:9, a slim stand-in without a cover). `detail`: on the page of the project. */
  readonly variant: 'card' | 'detail';
  /** A cover is loaded lazily unless it is the first one on the page. */
  readonly priority?: boolean;
}

/**
 * The cover of a project (BR6): a 16:9 picture cut from the middle, with the alternative text of the cover in the
 * language of the page, else the name of the project. A project without a cover keeps its layout without a picture
 * (the slim stand-in in a card, nothing on the page of the project). A picture that fails to load is replaced by a
 * neutral block of the same height, so the page does not jump (BR6.4).
 */
export function ProjectCover({
  cover,
  title,
  locale,
  variant,
  priority = false,
}: ProjectCoverProps) {
  const [failed, setFailed] = useState(false);
  const picture = useRef<HTMLImageElement>(null);

  // The picture comes in the HTML of the server: when it fails before the page is hydrated, `onError` never fires, so
  // a picture that has already finished without any pixel is taken as failed here.
  useEffect(() => {
    const image = picture.current;
    if (image && image.complete && image.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  if (!cover) {
    return variant === 'card' ? <MediaPlaceholder variant="cover" /> : null;
  }
  if (failed) {
    return variant === 'card' ? (
      <span
        className="media-cover media-placeholder media-cover-failed"
        aria-hidden="true"
        data-testid="project-cover-fallback"
      />
    ) : (
      <span
        className="project-cover media-placeholder"
        aria-hidden="true"
        data-testid="project-cover-fallback"
      />
    );
  }
  const alt = pick(cover.alt, locale) ?? title;
  return variant === 'card' ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={picture}
      className="media-cover"
      src={cover.publicPath}
      alt={alt}
      width={640}
      height={360}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      data-testid="media-image"
      onError={() => setFailed(true)}
    />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={picture}
      className="project-cover"
      src={cover.publicPath}
      alt={alt}
      width={960}
      height={540}
      decoding="async"
      data-testid="project-cover"
      onError={() => setFailed(true)}
    />
  );
}
