import type { ReactNode } from 'react';
import { safeUrl } from '@/components/markdown/safe-url';

/**
 * The small part of Markdown that sits inside one line: `**bold**`, `*italic*`, `` `code` `` and `[text](address)`. Everything
 * else is text. It builds elements, never markup, and an address passes the same filter as the rest of the site.
 */
export function Inline({ text }: { readonly text: string }) {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(pattern)) {
    const at = match.index;
    if (at > last) {
      nodes.push(text.slice(last, at));
    }
    if (match[1] !== undefined) {
      nodes.push(<strong key={key++}>{match[1]}</strong>);
    } else if (match[2] !== undefined) {
      nodes.push(<em key={key++}>{match[2]}</em>);
    } else if (match[3] !== undefined) {
      nodes.push(<code key={key++}>{match[3]}</code>);
    } else {
      const href = safeUrl(match[5]!, 'href');
      nodes.push(
        href ? (
          <a key={key++} href={href} rel="noopener noreferrer">
            {match[4]}
          </a>
        ) : (
          match[4]
        ),
      );
    }
    last = at + match[0].length;
  }
  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return <>{nodes}</>;
}
