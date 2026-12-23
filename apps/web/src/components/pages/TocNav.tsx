'use client';

import { useEffect, useState } from 'react';

export interface TocEntry {
  readonly href: string;
  readonly label: string;
}

/** The table of contents of a case study: the entry of the section being read is marked with a bar and aria-current. */
export function TocNav({
  entries,
  label,
  title,
}: {
  readonly entries: readonly TocEntry[];
  readonly label: string;
  readonly title: string;
}) {
  const [current, setCurrent] = useState(entries[0]?.href ?? '');

  useEffect(() => {
    const targets = entries
      .map((entry) => document.getElementById(entry.href.slice(1)))
      .filter((node): node is HTMLElement => node !== null);
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(
      (records) => {
        const visible = records
          .filter((record) => record.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) {
          setCurrent(`#${visible.target.id}`);
        }
      },
      { rootMargin: '-20% 0px -65% 0px' },
    );
    targets.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [entries]);

  return (
    <nav aria-label={label} className="toc" data-testid="project-toc">
      <h2 className="toc-title sr-only">{title}</h2>
      <ol>
        {entries.map((entry) => (
          <li key={entry.href}>
            <a href={entry.href} aria-current={current === entry.href ? 'true' : undefined}>
              {entry.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
