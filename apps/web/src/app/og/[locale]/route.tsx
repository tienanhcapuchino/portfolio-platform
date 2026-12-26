import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LOCALES, siteUrl } from '@/lib/config';
import { pick } from '@/lib/content/localized';
import { profileOrNull, siteNameOf } from '@/lib/page-data';

export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const;

// Geist covers Vietnamese; with a font missing a glyph, the renderer would fetch one from outside.
const font = (file: string) => readFile(join(process.cwd(), 'assets/og', file));

/** The picture of a shared link: the name, the headline and the address of the site, in the language of the page. */
export async function GET(_request: Request, context: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await context.params;
  const locale = LOCALES.find((language) => language === raw);
  if (!locale) {
    return new Response('Not Found', { status: 404 });
  }
  const page = await profileOrNull('/');
  const headline = pick(page?.profile?.headline, locale);
  const [regular, bold] = await Promise.all([font('Geist-Regular.ttf'), font('Geist-Bold.ttf')]);
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 96px',
        background: '#1f2a33',
        color: '#f5f3ee',
        fontFamily: 'Geist',
      }}
    >
      <div style={{ width: 120, height: 12, background: '#ff6a13', marginBottom: 48 }} />
      <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.1 }}>
        {siteNameOf(page, locale)}
      </div>
      {headline ? <div style={{ fontSize: 40, marginTop: 28 }}>{headline}</div> : null}
      <div style={{ fontSize: 30, marginTop: 56, color: '#aab6bf' }}>{new URL(siteUrl()).host}</div>
    </div>,
    {
      ...SHARE_CARD_SIZE,
      fonts: [
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
        { name: 'Geist', data: bold, weight: 700, style: 'normal' },
      ],
      // The default of the framework keeps the picture for a year; the owner can change the words in the admin.
      headers: { 'Cache-Control': 'public, max-age=3600' },
    },
  );
}
