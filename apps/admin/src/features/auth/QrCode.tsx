import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** White border around the code, in modules; the QR standard asks for four. */
const QUIET_ZONE = 4;

/**
 * A QR code drawn as inline SVG from the module matrix of `qrcode-generator`. No image, data URL or
 * script is created, so the admin CSP (`default-src 'self'`) is untouched. It is loaded on demand: only
 * the setup screen imports it (lazy), so the main bundle does not carry the library. Dark on white
 * whatever the theme, because scanners need that contrast.
 */
export default function QrCode({ value, label }: { value: string; label: string }) {
  const { size, path } = useMemo(() => {
    // Type 0 picks the smallest version that holds the data; level M repairs a few smudged modules.
    const code = qrcode(0, 'M');
    code.addData(value);
    code.make();
    const count = code.getModuleCount();
    let drawn = '';
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (code.isDark(row, column)) {
          drawn += `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`;
        }
      }
    }
    return { size: count + QUIET_ZONE * 2, path: drawn };
  }, [value]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      className="size-48 rounded-md border border-border"
      data-testid="setup-qr"
    >
      <rect width={size} height={size} fill="#ffffff" />
      <path d={path} fill="#000000" shapeRendering="crispEdges" />
    </svg>
  );
}
