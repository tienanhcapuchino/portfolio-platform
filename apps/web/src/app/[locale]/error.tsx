'use client';

import { usePathname } from 'next/navigation';
import { UnavailableNotice } from '@/components/layout/UnavailableNotice';
import { localeOfPath } from '@/lib/locale-path';

/**
 * The page could not be built (the API fails and nothing good is kept, PS20): the 503 notice of the
 * language, inside the layout. A server component cannot set its own status, so the page is not
 * indexed instead (see the code summary); the sitemap route does answer a real 503.
 */
export default function LocaleError() {
  const locale = localeOfPath(usePathname() ?? '/');
  return (
    <>
      <meta name="robots" content="noindex" />
      <UnavailableNotice locale={locale} />
    </>
  );
}
