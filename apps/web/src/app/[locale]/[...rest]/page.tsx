import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { notFoundMetadata, resolveLocale, type LocaleParams } from '@/lib/page-data';

/** The browser draws a page that is not found again and takes the title from here, not from `not-found.tsx`. */
export async function generateMetadata(props: LocaleParams): Promise<Metadata> {
  return notFoundMetadata(await resolveLocale(props));
}

// Any address without a page of its own: the 404 of the language, inside its layout (PS24).
export default function UnknownPage(): never {
  notFound();
}
