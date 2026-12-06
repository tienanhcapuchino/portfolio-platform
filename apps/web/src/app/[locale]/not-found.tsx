import { headers } from 'next/headers';
import { ErrorPage } from '@/components/layout/ErrorPage';
import { isLocale } from '@/lib/config';

export default async function LocaleNotFound() {
  const requested = (await headers()).get('x-locale');
  return <ErrorPage locale={isLocale(requested) ? requested : 'en'} kind="not-found" />;
}
