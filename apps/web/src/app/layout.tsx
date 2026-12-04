import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Navbar } from '@/components/navbar';
import { profile } from '@/data/profile';
import './globals.css';

// A script nonce exists per request, so nothing is prerendered in this Unit.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: `${profile.name} - Portfolio`, template: `%s | ${profile.name}` },
  description: profile.headline,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Light and dark follow the operating system through the design tokens, without a script.
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="relative min-h-screen antialiased">
        <div className="mx-auto w-full max-w-2xl px-6 py-12 pb-28 sm:py-24">{children}</div>
        <Navbar />
      </body>
    </html>
  );
}
