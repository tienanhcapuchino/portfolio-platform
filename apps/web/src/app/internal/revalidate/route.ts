import { revalidateTag } from 'next/cache';
import { announceChange } from '@/lib/api/content-version';
import { logger } from '@/lib/logger';
import { verifyRevalidation } from '@/lib/revalidation';

export const dynamic = 'force-dynamic';

const unauthorized = () =>
  new Response(null, { status: 401, headers: { 'Cache-Control': 'no-store' } });

/**
 * The API tells the web that content changed (C8). Only the compose network reaches this path
 * (the proxy answers 404 to anything that came through the tunnel). Every failed check gives the
 * same 401. The tags are expired at once (`expire: 0`) and their
 * number goes up, so the next read fetches fresh data whatever the clocks say (`content-version.ts`).
 */
export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (declared > 4096) {
    return unauthorized();
  }
  const body = await request.text();
  const verdict = verifyRevalidation({
    secret: process.env.REVALIDATE_SECRET,
    signature: request.headers.get('x-signature'),
    timestamp: request.headers.get('x-timestamp'),
    body,
    now: Math.floor(Date.now() / 1000),
  });
  if (!verdict.ok) {
    logger().log('warn', 'revalidate rejected', { route: '/internal/revalidate', status: 401 });
    return unauthorized();
  }
  for (const tag of verdict.tags) {
    revalidateTag(tag, { expire: 0 });
    announceChange(tag);
  }
  logger().log('info', 'revalidated', {
    route: '/internal/revalidate',
    status: 200,
    tagCount: verdict.tags.length,
    pathCount: verdict.pathCount,
    durationMs: Date.now() - started,
  });
  return Response.json(
    { revalidated: verdict.tags.length },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
