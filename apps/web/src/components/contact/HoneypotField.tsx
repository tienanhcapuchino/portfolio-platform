'use client';

/**
 * A field no person sees, reaches with Tab, hears from a screen reader or gets filled in by the
 * browser (NFR3.3). A bot that fills it gets the answer of success and nothing is kept.
 */
export function HoneypotField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <div className="contact-trap" aria-hidden="true">
      <label htmlFor="contact-website">Website</label>
      <input
        id="contact-website"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        data-testid="contact-website"
      />
    </div>
  );
}
