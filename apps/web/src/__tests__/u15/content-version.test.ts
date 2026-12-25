import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ revalidateTag: vi.fn() }));

import { POST } from '@/app/internal/revalidate/route';
import { createApiClient } from '@/lib/api/api-fetch';
import { getPublicBranding } from '@/lib/api/branding';
import { resetContentVersions } from '@/lib/api/content-version';
import { sign } from '@/lib/revalidation';

const SECRET = 'a-secret-of-the-test-that-is-long-enough';

async function announce(tags: string[], signature?: string) {
  const body = JSON.stringify({ tags, paths: [] });
  const timestamp = String(Math.floor(Date.now() / 1000));
  return POST(
    new Request('http://web:3000/internal/revalidate', {
      method: 'POST',
      body,
      headers: {
        'x-timestamp': timestamp,
        'x-signature': signature ?? sign(SECRET, timestamp, body),
      },
    }),
  );
}

/** What the cache key of a read is made of: the address and the headers. */
function reader() {
  const keys: string[] = [];
  const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    keys.push(`${String(url)} ${JSON.stringify(init?.headers)}`);
    return Response.json([]);
  }) as unknown as typeof fetch;
  const client = createApiClient({ fetchImpl, baseUrl: () => 'http://api' });
  return {
    keys,
    fetchImpl,
    read: (path: string, tags: string[]) => client.apiFetch(path, { tags, route: 'test' }),
  };
}

beforeEach(() => {
  resetContentVersions();
  vi.stubEnv('REVALIDATE_SECRET', SECRET);
});
afterEach(() => {
  vi.unstubAllEnvs();
  resetContentVersions();
});

describe('a change that the API announces', () => {
  it('gives the reads of that content a new cache key, once per change, and no other read', async () => {
    const { keys, read } = reader();
    const both = async () => {
      await read('/project', ['project:a', 'projects']);
      await read('/profile', ['profile']);
    };
    await both();
    await both();
    expect((await announce(['project:a'])).status).toBe(200);
    await both();
    await both();
    await announce(['project:a']);
    await both();

    const project = keys.filter((key) => key.includes('/project '));
    const profile = keys.filter((key) => key.includes('/profile'));
    expect(project[1]).toBe(project[0]);
    expect(project[2]).not.toBe(project[1]);
    expect(project[3]).toBe(project[2]);
    expect(project[4]).not.toBe(project[3]);
    expect(new Set(profile).size).toBe(1);
  });

  it('does the same for the look of the site', async () => {
    const { keys, fetchImpl } = reader();
    const read = () => getPublicBranding('en', { fetchImpl, log: { log: () => undefined } });
    await read();
    await announce(['branding']);
    await read();
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('changes nothing when the message is not signed by the API', async () => {
    const { keys, read } = reader();
    await read('/project', ['projects']);
    expect((await announce(['projects'], 'f'.repeat(64))).status).toBe(401);
    await read('/project', ['projects']);
    expect(keys[1]).toBe(keys[0]);
  });
});
