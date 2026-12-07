export interface MediaImage {
  /** The address of the file on the site, such as `/media/avatar.jpg`. */
  readonly publicPath: string;
  /** Already in the language of the page (the caller turns the translated text into a string). */
  readonly alt: string;
}

export interface MediaPlaceholderProps {
  readonly variant: 'avatar' | 'cover';
  /** The name the initial of the avatar comes from. */
  readonly name?: string;
  /** Used for the initial when `name` is empty, so the circle is never blank. */
  readonly fallbackName?: string;
  readonly image?: MediaImage | null;
  /** A cover is loaded lazily unless it is the first one on the page. An avatar is always eager. */
  readonly priority?: boolean;
  /** Width and height of an avatar in pixels (the stylesheet scales it on a narrow screen). */
  readonly size?: number;
}

/**
 * The first letter of the name, in capitals. `Array.from` splits by character, not by UTF-16 unit,
 * so a letter with a mark (Vietnamese) or outside the basic plane is never cut in half. An empty
 * name falls back to `fallback`; when both are empty the result is `?`.
 */
export function initialOf(name: string | null | undefined, fallback?: string | null): string {
  for (const source of [name, fallback]) {
    const first = Array.from((source ?? '').trim())[0];
    if (first) {
      return first.toLocaleUpperCase();
    }
  }
  return '?';
}

/**
 * A picture of the person (`avatar`) or of a project (`cover`), or its stand-in when there is no
 * picture: a circle with the first letter of the name, or a 16:9 frame with a soft gradient. The
 * stand-in is decoration (`aria-hidden`): the name is already written next to it.
 *
 * An avatar is the largest element above the fold, so it is loaded at once and with high priority
 * (Q3). A picture that fails to load is not handled here (outside FR6.1); the browser shows the
 * alternative text.
 */
export function MediaPlaceholder({
  variant,
  name,
  fallbackName,
  image,
  priority = false,
  size = 128,
}: MediaPlaceholderProps) {
  if (variant === 'avatar') {
    return image ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        className="media-avatar"
        src={image.publicPath}
        alt={image.alt}
        width={size}
        height={size}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        data-testid="media-image"
      />
    ) : (
      <span
        className="media-avatar media-placeholder"
        aria-hidden="true"
        data-testid="media-placeholder"
      >
        {initialOf(name, fallbackName)}
      </span>
    );
  }
  return image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="media-cover"
      src={image.publicPath}
      alt={image.alt}
      width={640}
      height={360}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      data-testid="media-image"
    />
  ) : (
    <span
      className="media-cover media-placeholder"
      aria-hidden="true"
      data-testid="media-placeholder"
    />
  );
}
