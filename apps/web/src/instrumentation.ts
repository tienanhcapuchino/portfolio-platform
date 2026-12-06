/** Runs once when the server starts: the checks of its settings and the cache warm-up (LC8). */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== 'nodejs') {
    return;
  }
  const { assertRevalidateSecret, warmUp } = await import('@/lib/startup');
  assertRevalidateSecret(process.env);
  if (process.env.NEXT_PHASE !== 'phase-production-build' && process.env.WARM_UP !== 'off') {
    // In the background: the server must start answering without waiting for the API.
    setTimeout(() => void warmUp(), 500);
  }
}
