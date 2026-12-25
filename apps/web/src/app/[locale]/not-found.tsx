import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { isLocale } from '@/lib/config';
import { notFoundMetadata } from '@/lib/page-data';

export async function generateMetadata(): Promise<Metadata> {
  const requested = (await headers()).get('x-locale');
  return notFoundMetadata(isLocale(requested) ? requested : 'en');
}

export default async function LocaleNotFound() {
  const requested = (await headers()).get('x-locale');
  return <ErrorPage locale={isLocale(requested) ? requested : 'en'} kind="not-found" />;
}
