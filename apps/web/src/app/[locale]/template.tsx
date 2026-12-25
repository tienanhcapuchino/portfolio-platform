import type { ReactNode } from 'react';
import { SiteNavigation } from '@/components/layout/SiteNavigation';

/** Around every page of a language, the 404 and the error page included: their links open through the router. */
export default function LocaleTemplate({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      {children}
      <SiteNavigation />
    </>
  );
}
