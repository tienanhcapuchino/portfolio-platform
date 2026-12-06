import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { defaultSiteName, isLocale, umami } from '@/lib/config';
import './globals.css';

// A script nonce exists per request, so nothing is prerendered; the data is cached per fetch.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: defaultSiteName(),
};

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

  return (
    <html lang={locale} className={GeistSans.variable} suppressHydrationWarning>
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
