import { getPublicBranding } from '@/lib/api/branding';

export const dynamic = 'force-dynamic';

/** Browsers and crawlers ask for `/favicon.ico` whatever the page declares: send them to the icon of the site. */
export async function GET(): Promise<Response> {
  const favicon = (await getPublicBranding('en'))?.favicon;
  return new Response(null, {
    status: 307,
    headers: { Location: favicon?.path ?? '/icon.svg', 'Cache-Control': 'public, max-age=3600' },
  });
}
