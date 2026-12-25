import type { ProfilePage } from '@portfolio/api-client';
import type { Locale } from '@/lib/config';
import { linkOfKind, pick } from '@/lib/content/localized';
import { localizedPath } from '@/lib/locale-path';
import { absoluteUrl } from '@/lib/seo';

/**
 * The structured data of the home page (schema.org `Person`), from what the page already shows; no e-mail address. A data
 * block is not run, so the content policy asks no nonce of it. `<` is escaped: a text of the admin cannot close the block.
 */
export function PersonData({
  locale,
  page,
}: {
  readonly locale: Locale;
  readonly page: ProfilePage;
}) {
  const profile = page.profile;
  const name = pick(profile?.fullName, locale);
  if (!profile || !name) {
    return null;
  }
  const headline = pick(profile.headline, locale);
  const summary = pick(profile.summary, locale);
  const sameAs = (['github', 'linkedin'] as const).flatMap((kind) => {
    const url = linkOfKind(profile.links, kind)?.url;
    return url?.startsWith('https://') ? [url] : [];
  });
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name,
    url: absoluteUrl(localizedPath(locale, '/')),
    ...(headline ? { jobTitle: headline } : {}),
    ...(summary ? { description: summary } : {}),
    ...(profile.avatar ? { image: absoluteUrl(profile.avatar.publicPath) } : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
  return (
    <script
      type="application/ld+json"
      data-testid="person-data"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
