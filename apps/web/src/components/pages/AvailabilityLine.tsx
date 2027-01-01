export function AvailabilityLine({ text }: { text: string | null }) {
  if (!text) return null;

  return (
    <p className="w-avail" data-testid="availability-line">
      {text.replaceAll(' · ', ' ·\u00a0')}
    </p>
  );
}
