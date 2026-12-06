import { getCvAvailability, getProfilePage, getProjects } from '@/lib/api/content';
import { logger } from '@/lib/logger';

export const MIN_SECRET_LENGTH = 32;

/**
 * In production the web does not start without a shared secret of at least 32 characters
 * (NFR6.2): without it the endpoint that takes refresh calls could not tell a real call apart.
 * The error names the variable, never a value.
 */
export function assertRevalidateSecret(env: Record<string, string | undefined>): void {
  if (env.NODE_ENV !== 'production' || env.NEXT_PHASE === 'phase-production-build') {
    return;
  }
  const secret = env.REVALIDATE_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `REVALIDATE_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters in production`,
    );
  }
}

/**
 * Fills the cache once after the start, so the first visitor does not pay for the cold calls (PD1).
 * It never throws: a failed warm-up is only logged.
 */
export async function warmUp(): Promise<void> {
  const calls = [getProfilePage('warm-up'), getProjects('warm-up'), getCvAvailability('warm-up')];
  const results = await Promise.allSettled(calls);
  const failed = results.filter((result) => result.status === 'rejected').length;
  logger().log(failed > 0 ? 'warn' : 'info', 'Cache warm-up finished', {
    route: 'warm-up',
    outcome: failed > 0 ? 'partial' : 'ok',
    tagCount: results.length - failed,
  });
}
