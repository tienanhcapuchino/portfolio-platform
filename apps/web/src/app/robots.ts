import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/config';

// Written per request: a file made with the image would keep the address of the build machine, whatever SITE_URL says.
export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/internal/', '/api/'] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
