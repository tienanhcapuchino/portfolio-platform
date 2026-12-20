import { createHash } from 'node:crypto';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import {
  COMPONENT_TAGS,
  LISTED_ELEMENTS,
  remarkComponents,
} from '@/components/markdown/directives';
import { isExternal, safeUrl } from '@/components/markdown/safe-url';
import { topHeadings } from '@/lib/content/headings';

/** The elements the site draws from Markdown (the shared list plus the tags of the three components); everything else is left out (SD2). */
export const ALLOWED_ELEMENTS = [...LISTED_ELEMENTS, ...COMPONENT_TAGS];

const CACHE_LIMIT = 100;
const compiled = new Map<string, ReactElement>();

/** Anchors of the highest headings by the line they start on (see `topHeadings`); empty when the text asks for none. */
type Anchors = ReadonlyMap<number, string>;

function heading(level: number, offset: number, anchors: Anchors) {
  const shown = Math.min(level + offset, 6);
  const Tag = `h${shown}` as 'h2';
  const Heading = ({
    children,
    node,
  }: {
    children?: ReactNode;
    node?: { position?: { start: { line: number } } };
  }) => <Tag id={anchors.get(node?.position?.start.line ?? -1)}>{children}</Tag>;
  return Heading;
}

function languageOf(children: ReactNode): string | null {
  const child = Array.isArray(children) ? children[0] : children;
  const className = (child as ReactElement<{ className?: string }> | undefined)?.props?.className;
  return /language-([\w+#-]+)/.exec(className ?? '')?.[1] ?? null;
}

function componentsFor(offset: number, anchors: Anchors): Components {
  return {
    h1: heading(1, offset, anchors),
    h2: heading(2, offset, anchors),
    h3: heading(3, offset, anchors),
    h4: heading(4, offset, anchors),
    h5: heading(5, offset, anchors),
    h6: heading(6, offset, anchors),
    a: ({ href, children }: ComponentProps<'a'>) =>
      href ? (
        <a href={href} rel={isExternal(href) ? 'noopener noreferrer nofollow' : undefined}>
          {children}
        </a>
      ) : (
        <span>{children}</span>
      ),
    img: ({ src, alt }: ComponentProps<'img'>) =>
      typeof src === 'string' && src !== '' ? (
        // The address is a path of the media library (safeUrl); next/image would add nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt ?? ''} loading="lazy" decoding="async" />
      ) : null,
    pre: ({ children }: ComponentProps<'pre'>) => {
      const language = languageOf(children);
      return (
        <div className="code-block">
          {language ? <span className="code-language">{language}</span> : null}
          {/* The block scrolls by itself, so the keyboard must be able to reach it. */}
          <pre tabIndex={0}>{children}</pre>
        </div>
      );
    },
    table: ({ children }: ComponentProps<'table'>) => (
      <div className="table-scroll" tabIndex={0}>
        <table>{children}</table>
      </div>
    ),
  };
}

/**
 * The tree of a Markdown text. Parsing is done once per text: the result is kept in a small
 * least recently used store keyed by the text (PD2), so a changed text is a new key.
 */
function compile(source: string, offset: number, anchored: boolean): ReactElement {
  const key = `${offset}|${anchored ? 'a' : '-'}|${createHash('sha256').update(source).digest('hex')}`;
  const cached = compiled.get(key);
  if (cached) {
    compiled.delete(key);
    compiled.set(key, cached);
    return cached;
  }
  const tree = Markdown({
    children: source,
    remarkPlugins: [remarkGfm, remarkDirective, remarkComponents],
    allowedElements: ALLOWED_ELEMENTS,
    unwrapDisallowed: true,
    urlTransform: safeUrl,
    components: componentsFor(
      offset,
      new Map(anchored ? topHeadings(source).map((item) => [item.line, item.id]) : []),
    ),
  });
  compiled.set(key, tree);
  if (compiled.size > CACHE_LIMIT) {
    const oldest = compiled.keys().next().value;
    if (oldest !== undefined) {
      compiled.delete(oldest);
    }
  }
  return tree;
}

/** For tests. */
export function markdownCacheSize(): number {
  return compiled.size;
}

export interface MarkdownContentProps {
  readonly source: string | null | undefined;
  /** How many levels the headings go down; the default makes `#` an `h2`, so the page has one `h1` (PS11). */
  readonly headingOffset?: number;
  /** The highest headings get an `id` (the same ones `topHeadings` lists), so a table of contents can link to them. */
  readonly anchors?: boolean;
}

/**
 * Markdown with tables, lists, code blocks, images and links (D1, PS11). Raw HTML and MDX are
 * shown as plain text and never run. An empty text draws nothing.
 */
export function MarkdownContent({
  source,
  headingOffset = 1,
  anchors = false,
}: MarkdownContentProps) {
  if (!source || source.trim() === '') {
    return null;
  }
  return <div className="markdown">{compile(source, headingOffset, anchors)}</div>;
}
