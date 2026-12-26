// @vitest-environment node
const branding = vi.hoisted(() => ({ getPublicBranding: vi.fn() }));
vi.mock('@/lib/api/branding', () => branding);

import { GET } from '@/app/favicon.ico/route';

describe('/favicon.ico', () => {
  it('sends the browser to the favicon the owner chose', async () => {
    branding.getPublicBranding.mockResolvedValue({ favicon: { path: '/api/public/media/f.webp' } });

    const response = await GET();

    expect(response.status).toBe(307);
    expect(response.headers.get('Location')).toBe('/api/public/media/f.webp');
  });

  it.each([null, { favicon: null }])('falls back to the default icon (%o)', async (look) => {
    branding.getPublicBranding.mockResolvedValue(look);

    expect((await GET()).headers.get('Location')).toBe('/icon.svg');
  });
});
