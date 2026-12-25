import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { isLocale } from '@/lib/config';
import { notFoundMetadata } from '@/lib/page-data';

export async function generateMetadata(): Promise<Metadata> {
  const requested = (await headers()).get('x-locale');
  return notFoundMetadata(isLocale(requested) ? requested : 'en');
}

// Only reached by paths outside the language tree (for example an unknown file under /media).
export default async function NotFound() {
  const requested = (await headers()).get('x-locale');
  return (
    <main id="content" className="site-main" data-testid="root-not-found">
      <ErrorPage locale={isLocale(requested) ? requested : 'en'} kind="not-found" />
    </main>
  );
}
