import type { AnchorHTMLAttributes } from 'react';

export interface SiteLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  readonly href: string;
  /** `false` keeps the place on the page: the language switch opens the same page in the other language. */
  readonly scroll?: boolean;
}

/**
 * A link to another page of the site. It is a plain anchor with a mark; `SiteNavigation` sees the click and changes the page
 * without loading the document again. `next/link` does the same, but adds about 6 KB to every page, over the budget of 150 KB,
 * and most of it is reading ahead, which pages made per request do not need. Files (the CV, the feed), other sites and places
 * on the same page stay anchors without the mark.
 */
export function SiteLink({ scroll = true, ...props }: SiteLinkProps) {
  return <a {...props} data-nav={scroll ? 'top' : 'stay'} />;
}
