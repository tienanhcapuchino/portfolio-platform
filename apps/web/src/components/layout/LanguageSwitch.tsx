'use client';

import { usePathname } from 'next/navigation';
import type { Locale } from '@/lib/config';
import { localizedPath, otherLocale, stripLocale } from '@/lib/locale-path';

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
  const path = stripLocale(usePathname() ?? '/');
  return (
    <a
      className="lang-switch"
      href={localizedPath(target, path)}
      hrefLang={target}
      lang={target}
      aria-label={label}
      data-testid="language-switch"
    >
      {otherName}
    </a>
  );
}
