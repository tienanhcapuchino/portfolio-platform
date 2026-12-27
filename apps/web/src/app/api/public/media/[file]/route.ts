import { apiBaseUrl } from '@/lib/config';
import { isLibraryFile } from '@/lib/media/portrait';

const TIMEOUT_MS = 4500;

/**
 * The original of a library image, for the image optimizer of Next.js: it asks this server for the file, and the web has no
 * such file of its own. In production the tunnel sends the `/api/public/` of a visitor to the api, so only the optimizer
 * comes here.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ file: string }> },
): Promise<Response> {
  const { file } = await context.params;
  if (!isLibraryFile(file)) {
    return new Response('Not Found', { status: 404 });
  }
  let answer: Response;
  try {
    answer = await fetch(`${apiBaseUrl()}/api/public/media/${file}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return new Response('Service Unavailable', { status: 503 });
  }
  if (!answer.ok) {
    return new Response(null, { status: answer.status });
  }
  const headers = new Headers();
  for (const name of ['Content-Type', 'Cache-Control']) {
    const value = answer.headers.get(name);
    if (value !== null) {
      headers.set(name, value);
    }
  }
  return new Response(answer.body, { headers });
}
