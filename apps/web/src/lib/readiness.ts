import { apiBaseUrl } from '@/lib/config';

export interface Readiness {
  status: 'healthy' | 'unhealthy';
  checks: { name: string; status: 'healthy' | 'unhealthy' }[];
}

const TIMEOUT_MS = 3000;
// The address is public and each answer of the api asks the database the site shares with other services (ADR-0049):
// one question every five seconds, whatever the number of callers.
const CACHE_MS = 5000;

const NO_API: Readiness = { status: 'unhealthy', checks: [{ name: 'api', status: 'unhealthy' }] };

const isVerdict = (value: unknown): value is Readiness['status'] =>
  value === 'healthy' || value === 'unhealthy';

/** Only the names and verdicts are passed on; null when the answer is not a readiness report. */
function parse(body: unknown): Readiness | null {
  const { status, checks } = (body ?? {}) as { status?: unknown; checks?: unknown };
  if (!isVerdict(status) || !Array.isArray(checks)) return null;

  const clean: Readiness['checks'] = [];
  for (const check of checks) {
    const { name, status: verdict } = (check ?? {}) as { name?: unknown; status?: unknown };
    if (typeof name !== 'string' || !isVerdict(verdict)) return null;
    clean.push({ name, status: verdict });
  }
  return { status, checks: clean };
}

async function ask(): Promise<Readiness> {
  try {
    const response = await fetch(`${apiBaseUrl()}/health/ready`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const report = parse(await response.json());
    if (!report) return NO_API;
    return response.ok ? report : { ...report, status: 'unhealthy' };
  } catch {
    return NO_API;
  }
}

let cached: { at: number; report: Readiness } | null = null;
let pending: Promise<Readiness> | null = null;

export function readiness(): Promise<Readiness> {
  if (cached && performance.now() - cached.at < CACHE_MS) return Promise.resolve(cached.report);

  pending ??= ask().then((report) => {
    cached = { at: performance.now(), report };
    pending = null;
    return report;
  });
  return pending;
}
