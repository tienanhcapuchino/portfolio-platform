'use client';

/** From this many characters left, the counter is read aloud. */
export const COUNTER_ANNOUNCE_AT = 100;

export interface CharacterCounterProps {
  /** Length of the trimmed text, in code points. */
  readonly length: number;
  readonly max: number;
  /** Texts with `{count}`. */
  readonly remaining: string;
  readonly over: string;
}

export function CharacterCounter({ length, max, remaining, over }: CharacterCounterProps) {
  const left = max - length;
  const message =
    left > COUNTER_ANNOUNCE_AT
      ? ''
      : (left < 0 ? over : remaining).replace('{count}', String(Math.abs(left)));
  return (
    <>
      <span className="contact-counter muted" data-testid="contact-counter">
        {length}/{max}
      </span>
      <span className="sr-only" aria-live="polite" data-testid="contact-counter-announcement">
        {message}
      </span>
    </>
  );
}
