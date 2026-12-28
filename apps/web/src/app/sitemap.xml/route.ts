import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { privacyLocales } from '@/lib/content/localized';
import { getProjects, getPage } from '@/lib/api/content';
import { siteUrl, type Locale } from '@/lib/config';
import { renderSitemap, sitemapEntries } from '@/lib/sitemap';

export const dynamic = 'force-dynamic';

/** The languages of the policy; none while it cannot be read, so that the other addresses stay. */
async function policyLanguages(): Promise<Locale[]> {
  try {
    const policy = await getPage('privacy', '/sitemap.xml');
    return policy.kind === 'ok' ? privacyLocales(policy.data) : [];
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      return [];
    }
    throw error;
  }
}

export async function GET(): Promise<Response> {
  try {
    const [result, languages] = await Promise.all([getProjects('/sitemap.xml'), policyLanguages()]);
    const projects = result.kind === 'ok' ? result.data : [];
    return new Response(renderSitemap(sitemapEntries(projects, languages), siteUrl()), {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch (error) {
    if (error instanceof ApiUnavailableError) {
      // A real 503: a crawler keeps the sitemap it had instead of learning an empty one (PS20).
      return new Response('Service Unavailable', {
        status: 503,
        headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
      });
    }
    throw error;
  }
}
