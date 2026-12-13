import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';

const SAMPLES = join(process.cwd(), '..', '..', 'contracts', 'markdown', 'samples');

/** The normal form both sides compare (contracts/markdown/README.md); the .NET test has the same steps. */
export function normalize(html: string): string {
  let text = html.replace(/<span class="code-language">[^<]*<\/span>/g, '');
  text = text.replace(/<\/?(?:div|span)\b[^>]*>/g, '');
  text = text.replace(
    /<(\/?)([A-Za-z][A-Za-z0-9]*)([^>]*?)\/?>/g,
    (_all, closing: string, tag: string, rest: string) => {
      const name = tag.toLowerCase();
      if (closing) {
        return `</${name}>`;
      }
      const attributes = [...rest.matchAll(/([A-Za-z][A-Za-z0-9-]*)="([^"]*)"/g)]
        .map((match) => ({ name: match[1] ?? '', value: match[2] ?? '' }))
        .filter(
          (a) =>
            !['tabindex', 'loading', 'decoding', 'rel', 'style'].includes(a.name) &&
            (a.name !== 'class' || name === 'code'),
        )
        .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
        .map((a) => ` ${a.name}="${a.value}"`);
      return `<${name}${attributes.join('')}>`;
    },
  );
  text = text.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&#39;', "'");
  text = text.replace(/\s+/g, ' ');
  text = text.replace(/ <\//g, '</');
  text = text.replace(/>\s+</g, '><');
  text = text.replace(
    /(<(?:\/?(?:p|ul|ol|li|h[1-6]|blockquote|pre|table|thead|tbody|tr|th|td|aside|figure|figcaption)|hr)>) /g,
    '$1',
  );
  return text.trim();
}

const names = readdirSync(SAMPLES)
  .filter((file) => file.endsWith('.md'))
  .map((file) => file.slice(0, -3))
  .sort();

describe('the shared Markdown samples (BR4.1)', () => {
  it('finds the samples', () => {
    expect(names.length).toBeGreaterThanOrEqual(10);
  });

  it.each(names)('%s renders to the expected HTML', (name) => {
    const errorsFile = join(SAMPLES, `${name}.errors.json`);
    const compareHtml = existsSync(errorsFile)
      ? (JSON.parse(readFileSync(errorsFile, 'utf8')) as { compareHtml: boolean }).compareHtml
      : true;
    if (!compareHtml) {
      return;
    }
    const source = readFileSync(join(SAMPLES, `${name}.md`), 'utf8');
    const expected = readFileSync(join(SAMPLES, `${name}.expected.html`), 'utf8');

    const html = renderToStaticMarkup(<MarkdownContent source={source} headingOffset={0} />);

    expect(normalize(html)).toBe(normalize(expected));
  });
});
