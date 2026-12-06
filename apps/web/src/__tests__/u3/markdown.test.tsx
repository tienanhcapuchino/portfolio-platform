import { render } from '@testing-library/react';
import { MarkdownContent, markdownCacheSize } from '@/components/markdown/MarkdownContent';
import { isExternal, safeUrl } from '@/components/markdown/safe-url';

const html = (source: string, offset?: number) =>
  render(<MarkdownContent source={source} headingOffset={offset} />).container;

describe('safeUrl', () => {
  it.each([
    ['https://a.example/x', 'href', 'https://a.example/x'],
    ['http://a.example', 'href', 'http://a.example'],
    ['mailto:a@b.c', 'href', 'mailto:a@b.c'],
    ['/projects/x', 'href', '/projects/x'],
    ['#part', 'href', '#part'],
    ['?tag=a', 'href', '?tag=a'],
    ['/media/a.png', 'src', '/media/a.png'],
  ])('keeps %s as %s', (url, key, expected) => {
    expect(safeUrl(url, key)).toBe(expected);
  });

  it.each([
    ['javascript:alert(1)', 'href'],
    ['  JaVaScRiPt:alert(1)', 'href'],
    ['data:text/html,x', 'href'],
    ['vbscript:x', 'href'],
    ['//evil.example/x', 'href'],
    ['/\\evil.example', 'href'],
    ['java\nscript:alert(1)', 'href'],
    ['', 'href'],
    ['relative/path', 'href'],
    ['https://a.example/x.png', 'src'],
    ['/media/../secret', 'src'],
    ['/media/', 'src'],
    ['data:image/png;base64,AAAA', 'src'],
    ['https://a.example', 'cite'],
  ])('removes %s for %s', (url, key) => {
    expect(safeUrl(url, key)).toBe('');
  });

  it('tells external links apart', () => {
    expect(isExternal('https://x')).toBe(true);
    expect(isExternal('/x')).toBe(false);
  });
});

describe('MarkdownContent', () => {
  it('draws nothing for an empty text', () => {
    expect(render(<MarkdownContent source="  " />).container).toBeEmptyDOMElement();
    expect(render(<MarkdownContent source={null} />).container).toBeEmptyDOMElement();
  });

  it('renders tables, lists, code and images', () => {
    const root = html(
      '| a | b |\n|---|---|\n| 1 | 2 |\n\n- one\n- two\n\n```ts\nconst x = 1;\n```\n\n![alt text](/media/a.png)\n\n~~gone~~',
    );

    expect(root.querySelector('table')).not.toBeNull();
    expect(root.querySelector('.table-scroll')?.getAttribute('tabindex')).toBe('0');
    expect(root.querySelectorAll('li')).toHaveLength(2);
    expect(root.querySelector('.code-language')?.textContent).toBe('ts');
    expect(root.querySelector('pre')?.getAttribute('tabindex')).toBe('0');
    expect(root.querySelector('img')?.getAttribute('alt')).toBe('alt text');
    expect(root.querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(root.querySelector('del')).not.toBeNull();
  });

  it('shows a code block without a language and an image without alt text', () => {
    const root = html('```\nplain\n```\n\n![](/media/b.png)');

    expect(root.querySelector('.code-language')).toBeNull();
    expect(root.querySelector('img')?.getAttribute('alt')).toBe('');
  });

  it('moves headings down so the page keeps one h1', () => {
    expect(html('# A\n\n## B').querySelectorAll('h2, h3')).toHaveLength(2);
    expect(html('# A', 1).querySelector('h2')).not.toBeNull();
    expect(html('###### F', 3).querySelector('h6')).not.toBeNull();
    expect(html('# A', 2).querySelector('h3')).not.toBeNull();
  });

  it('marks external links and leaves internal ones alone', () => {
    const root = html('[a](https://x.example) [b](/projects)');
    const [external, internal] = Array.from(root.querySelectorAll('a'));

    expect(external.getAttribute('rel')).toBe('noopener noreferrer nofollow');
    expect(internal.getAttribute('rel')).toBeNull();
  });

  describe('XSS', () => {
    it('shows raw HTML as text and never makes elements of it', () => {
      const root = html(
        '<script>window.hacked=1</script>\n\n<img src=x onerror="window.hacked=1">\n\n<iframe src="//e"></iframe>',
      );

      expect(root.querySelector('script, iframe')).toBeNull();
      expect(root.querySelector('img')).toBeNull();
      expect(root.innerHTML).not.toContain('<img');
      expect((window as unknown as { hacked?: number }).hacked).toBeUndefined();
    });

    it('drops the address of a dangerous link and keeps its text', () => {
      const root = html(
        '[click](javascript:alert(1)) [data](data:text/html,x) [net](//evil.example)',
      );

      expect(root.querySelector('a')).toBeNull();
      expect(root.textContent).toContain('click');
      expect(root.innerHTML).not.toContain('javascript:');
    });

    it('draws no image outside the media library', () => {
      const root = html(
        '![x](https://evil.example/t.png) ![y](data:image/png;base64,AAAA) ![z](/media/../x.png)',
      );

      expect(root.querySelector('img')).toBeNull();
    });

    it('does not run MDX or expressions', () => {
      const root = html('import X from "x"\n\n<X />\n\n{window.hacked = 1}');

      expect(root.querySelector('x')).toBeNull();
      expect((window as unknown as { hacked?: number }).hacked).toBeUndefined();
    });
  });

  it('keeps a bounded cache of compiled texts', () => {
    for (let i = 0; i < 120; i++) {
      html(`text ${i}`);
    }

    expect(markdownCacheSize()).toBeLessThanOrEqual(100);
    const before = markdownCacheSize();
    html('text 119');
    expect(markdownCacheSize()).toBe(before);
  });
});
