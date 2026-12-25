'use client';

import { usePathname } from 'next/navigation';
import { SiteLink } from '@/components/ui/SiteLink';
import type { Locale } from '@/lib/config';
import { otherLocale, pathInOtherLanguage } from '@/lib/locale-path';

export interface LanguageSwitchProps {
  readonly locale: Locale;
  /** Name of the other language, in that language (it is what the link says). */
  readonly otherName: string;
  /** "Switch language to X" in the language of the page. */
  readonly label: string;
}

/**
 * A plain link to the same page in the other language (PS1). It is an anchor with `hreflang`, so it
 * works without scripts and a page that does not exist in that language answers with its own notice (P9).
 */
export function LanguageSwitch({ locale, otherName, label }: LanguageSwitchProps) {
  const target = otherLocale(locale);
  const pathname = usePathname() ?? '/';
  return (
    <SiteLink
      className="lang-switch"
      href={pathInOtherLanguage(locale, pathname)}
      scroll={false}
      hrefLang={target}
      lang={target}
      aria-label={`${label}: ${target.toUpperCase()}`}
      data-testid="language-switch"
    >
      {/* A narrow dock shows the code, a wide one the name. The accessible name is `label` and the
          code, so the visible text is always part of it (WCAG 2.5.3 Label in Name). */}
      <span className="lang-code">{target.toUpperCase()}</span>
      <span className="lang-name">{otherName}</span>
    </SiteLink>
  );
}
