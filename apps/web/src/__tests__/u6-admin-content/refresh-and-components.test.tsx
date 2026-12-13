import { renderToStaticMarkup } from 'react-dom/server';
import { MarkdownContent } from '@/components/markdown/MarkdownContent';
import { pageTags } from '@/lib/api/content';
import { isKnownTag, sign, verifyRevalidation } from '@/lib/revalidation';

const SECRET = 'a'.repeat(40);
const IMAGE = '0b9c1f3e-6a2d-4c58-9d11-7e3a5b8f2c40';

describe('the tags a refresh may name (C8u)', () => {
  it('accepts the tag of one policy page, and still no tag that is not a slug', () => {
    expect(isKnownTag('page:privacy')).toBe(true);
    expect(isKnownTag('page:terms-of-use')).toBe(true);
    expect(isKnownTag('page:')).toBe(false);
    expect(isKnownTag('page:Privacy')).toBe(false);
    expect(isKnownTag('page:a/b')).toBe(false);
    expect(isKnownTag('pages')).toBe(true);
    expect(isKnownTag('profile')).toBe(true);
    expect(isKnownTag('other:x')).toBe(false);
  });

  it('passes a signed message that names a page tag, and drops the tags it does not know', () => {
    const body = JSON.stringify({ tags: ['pages', 'page:privacy', 'page:BAD', 'unknown'] });
    const timestamp = '1000';

    const verdict = verifyRevalidation({
      secret: SECRET,
      signature: sign(SECRET, timestamp, body),
      timestamp,
      body,
      now: 1000,
    });

    expect(verdict).toEqual({ ok: true, tags: ['pages', 'page:privacy'], pathCount: 0 });
  });

  it('reads a policy page under the tags that every change of it announces', () => {
    expect(pageTags('privacy')).toEqual(['pages', 'sitemap', 'page:privacy']);
  });
});

describe('the three components of the Markdown (BR4.4)', () => {
  const render = (source: string) =>
    renderToStaticMarkup(<MarkdownContent source={source} headingOffset={0} />);

  it('draws a note and a warning as asides with their own mark and the Markdown inside', () => {
    const html = render(':::note\nRemember **this**.\n:::\n\n:::warning\nCareful.\n:::');

    expect(html).toMatch(/<aside[^>]*data-component="note"[^>]*>[\s\S]*<strong>this<\/strong>/);
    expect(html).toMatch(/<aside[^>]*data-component="warning"[^>]*>[\s\S]*Careful\./);
  });

  it('draws a figure with its image from the library and its caption', () => {
    const html = render(`:::figure{src="/media/${IMAGE}" alt="A chart"}\nThe *caption*.\n:::`);

    expect(html).toContain('<figure');
    expect(html).toContain(`src="/media/${IMAGE}"`);
    expect(html).toContain('alt="A chart"');
    expect(html).toMatch(/<figcaption>[\s\S]*<em>caption<\/em>/);
  });

  it('draws nothing for a figure whose image is not of the library', () => {
    const html = render(':::figure{src="https://evil.test/x.png" alt="x"}\nC\n:::');

    expect(html).not.toContain('<img');
    expect(html).not.toContain('evil.test');
  });

  it('leaves a component that is not on the list out, never draws it as a component', () => {
    const html = render(':::danger\nBoom\n:::');

    expect(html).not.toContain('<aside');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('Boom');
  });

  it('keeps a colon in a sentence as a colon', () => {
    expect(render('Time is 10:30 and :smile: stays.')).toContain('10:30 and :smile: stays.');
  });

  it('never runs a script, an event attribute or a javascript address that a text carries', () => {
    const html = render(
      '<script>alert(1)</script>\n\n[x](javascript:alert(1))\n\n<img src=x onerror=alert(1)>',
    );

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href="javascript:');
  });
});
