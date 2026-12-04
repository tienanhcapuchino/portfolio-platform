export const dynamic = 'force-dynamic';

/** Liveness of the web process; it depends on nothing else. */
export function GET() {
  return Response.json({ status: 'healthy' }, { headers: { 'Cache-Control': 'no-store' } });
}
