import { ApiUnavailableError } from '@/lib/api/api-fetch';
import { getProjects } from '@/lib/api/content';
import { siteUrl } from '@/lib/config';
import { renderSitemap, sitemapEntries } from '@/lib/sitemap';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const result = await getProjects('/sitemap.xml');
    const projects = result.kind === 'ok' ? result.data : [];
    return new Response(renderSitemap(sitemapEntries(projects), siteUrl()), {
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
