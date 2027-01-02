import { readiness } from '@/lib/readiness';

export const dynamic = 'force-dynamic';

/** Readiness of the site for an outside monitor: 200 when the api and its database answer, 503 otherwise. */
export async function GET() {
  const report = await readiness();
  return Response.json(report, {
    status: report.status === 'healthy' ? 200 : 503,
    headers: { 'Cache-Control': 'no-store' },
  });
}
