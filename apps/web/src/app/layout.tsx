import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { getPublicBranding } from '@/lib/api/branding';
import { themeOf } from '@/lib/branding/model';
import { defaultSiteName, isLocale, umami, type Locale } from '@/lib/config';
import './fonts.css';
import './globals.css';
import './tokens-v7.css';
import './shared.css';
import './frame.css';
import './palette.css';
// The sheet generated from the prototype comes last: it is one cascade for every page (scripts/build-proto-css.mjs site).
import './site-v7.css';

// A script nonce exists per request, so nothing is prerendered; the data is cached per fetch.
export const dynamic = 'force-dynamic';

/** The language of the request, from the header the proxy sets; English when it is missing. */
async function requestLocale(): Promise<Locale> {
  const requested = (await headers()).get('x-locale');
  return isLocale(requested) ? requested : 'en';
}

/**
 * The favicon is the square image the owner chose; without one the default `icon.svg` of this
 * folder stays (BR23.2). The read is the same one the layout makes, so it costs nothing more.
 */
export async function generateMetadata(): Promise<Metadata> {
  const favicon = (await getPublicBranding(await requestLocale()))?.favicon;
  if (!favicon) {
    return { title: defaultSiteName() };
  }
  const sizes = `${favicon.width}x${favicon.height}`;
  return { title: defaultSiteName(), icons: { icon: [{ url: favicon.path, sizes }] } };
}

/**
 * Runs before the first paint, with the nonce of the request (SD1): the saved colour mode, the
 * `js` class that lets the stylesheet tell a page with scripts from one without (PS8), and the
 * campaign of the visit kept for the CV download (PS34). Storage can be blocked: every step is guarded.
 */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement;d.classList.add('js');try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark'){d.classList.add(t);}}catch(e){}try{var c=new URLSearchParams(location.search).get('utm_campaign');if(c){sessionStorage.setItem('utm_campaign',c);}}catch(e){}})();`;

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const requestHeaders = await headers();
  const nonce = requestHeaders.get('x-nonce') ?? undefined;
  const requested = requestHeaders.get('x-locale');
  const locale = isLocale(requested) ? requested : 'en';
  const analytics = umami();
  // The theme is in the first HTML the visitor gets, so the page never shows another theme first (BR24.5).
  const theme = themeOf((await getPublicBranding(locale))?.public);

  return (
    // `data-scroll-behavior`: a new page opens at its top at once, although the page scrolls smoothly within itself.
    <html lang={locale} data-theme={theme} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className="relative min-h-screen antialiased">
        {children}
        {analytics ? (
          <Script
            src={analytics.scriptUrl}
            data-website-id={analytics.websiteId}
            data-do-not-track="true"
            strategy="afterInteractive"
            nonce={nonce}
          />
        ) : null}
      </body>
    </html>
  );
}
