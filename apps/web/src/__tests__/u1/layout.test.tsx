// @vitest-environment node
import { renderToStaticMarkup } from 'react-dom/server';
import RootLayout, { dynamic, metadata } from '@/app/layout';
import { profile } from '@/data/profile';

vi.mock('geist/font/sans', () => ({ GeistSans: { variable: 'font-sans-variable' } }));
vi.mock('geist/font/mono', () => ({ GeistMono: { variable: 'font-mono-variable' } }));

describe('layout', () => {
  it('is rendered per request and adds no script of its own', () => {
    const html = renderToStaticMarkup(RootLayout({ children: <p>content</p> }));

    expect(dynamic).toBe('force-dynamic');
    expect(html).toContain('<html lang="en" class="font-sans-variable font-mono-variable">');
    expect(html).toContain('<p>content</p>');
    // Every script of the page comes from the framework, which takes the nonce from the policy
    // of the request (see headers.test.ts).
    expect(html).not.toContain('<script');
  });

  it('offers a labelled link for every section and a description for search engines', () => {
    const html = renderToStaticMarkup(RootLayout({ children: null }));

    const links = html.match(/<a [^>]*data-testid="nav-[a-z]+"[^>]*>/g) ?? [];
    expect(links).toHaveLength(6);
    expect(links.every((link) => link.includes('aria-label="'))).toBe(true);
    expect(metadata.description).toBe(profile.headline);
  });
});
