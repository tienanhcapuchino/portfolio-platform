import { headingInfo, offsetFor } from '@/lib/content/headings';

describe('headingInfo', () => {
  it('reports no heading for a plain text and for nothing', () => {
    expect(headingInfo('Just a paragraph.')).toEqual({
      lowestLevel: null,
      startsWithHeading: false,
    });
    expect(headingInfo(null)).toEqual({ lowestLevel: null, startsWithHeading: false });
  });

  it('finds the highest heading and whether the text opens with one', () => {
    const info = headingInfo('\n\n## Problem\n\ntext\n\n### Detail\n');

    expect(info).toEqual({ lowestLevel: 2, startsWithHeading: true });
  });

  it('does not count a heading that comes after text as the opening', () => {
    expect(headingInfo('Intro first.\n\n## Problem')).toEqual({
      lowestLevel: 2,
      startsWithHeading: false,
    });
  });

  it('ignores lines that look like headings inside a code block', () => {
    const info = headingInfo('Text\n\n```bash\n# a comment\n```\n\n### Real');

    expect(info.lowestLevel).toBe(3);
  });

  it('does not take a hash without a space for a heading', () => {
    expect(headingInfo('#hashtag').lowestLevel).toBeNull();
  });
});

describe('offsetFor', () => {
  it('moves the highest heading to the wanted level and never up', () => {
    expect(offsetFor(headingInfo('# A'), 2)).toBe(1);
    expect(offsetFor(headingInfo('## A'), 2)).toBe(0);
    expect(offsetFor(headingInfo('### A'), 2)).toBe(0);
    expect(offsetFor(headingInfo('## A'), 3)).toBe(1);
  });

  it('uses the plain offset of the section when there is no heading', () => {
    expect(offsetFor(headingInfo('text'), 3)).toBe(2);
  });
});
