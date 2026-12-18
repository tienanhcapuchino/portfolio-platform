// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DEFAULT_COPYRIGHT_TEMPLATE, renderCopyright } from '@/lib/branding/copyright';

interface Case {
  readonly name: string;
  readonly template: string | null;
  readonly siteName?: string;
  readonly valid: boolean;
  readonly unknownPair: string | null;
  readonly rendered: string;
}

interface Cases {
  readonly year: number;
  readonly siteName: string;
  readonly defaultTemplate: string;
  readonly cases: readonly Case[];
}

// The same file the API runs (tests/Portfolio.UnitTests/Branding/Domain/PlaceholderCasesTests.cs).
const casesFile = new URL(
  '../../../../../contracts/branding/placeholder-cases.json',
  import.meta.url,
);
const shared = JSON.parse(readFileSync(fileURLToPath(casesFile), 'utf8')) as Cases;
const rows = shared.cases.map((c) => [c.name, c] as const);

describe('the placeholders of the copyright text (BR25.1, BR25.2)', () => {
  it('has the cases and the default template of the contract', () => {
    expect(shared.cases.length).toBeGreaterThan(20);
    expect(shared.defaultTemplate).toBe(DEFAULT_COPYRIGHT_TEMPLATE);
  });

  it.each(rows)('shows %s as the contract says', (_name, c) => {
    const shown = renderCopyright(c.template, shared.year, c.siteName ?? shared.siteName);

    expect(shown).toBe(c.rendered);
  });

  it('puts the value in once: a name that holds a placeholder is not scanned again', () => {
    expect(renderCopyright('{name} {year}', 2030, '{year}')).toBe('{year} 2030');
  });

  it('keeps `$` patterns of a name as written', () => {
    expect(renderCopyright('{name}', 2026, "A$&B$1$'")).toBe("A$&B$1$'");
  });

  it('turns an attack string into text, never markup (BR25.4)', () => {
    const text = '<img src=x onerror=alert(1)> {name}';

    const shown = renderCopyright(text, 2026, '</footer>');

    expect(shown).toBe('<img src=x onerror=alert(1)> </footer>');
  });
});
