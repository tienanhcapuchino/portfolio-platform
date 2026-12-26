'use client';

import { useSyncExternalStore } from 'react';
import { navPending } from '@/components/layout/nav-pending';

/**
 * A thin bar at the bottom of the header while a page that was asked for is on its way. The stylesheet keeps it out of sight for
 * the first 150 ms (`.nav-progress`), so a quick change shows none.
 */
export function NavProgress() {
  const pending = useSyncExternalStore(navPending.subscribe, navPending.get, () => null);
  // The key starts the wait again for a new target.
  return pending === null ? null : (
    <span key={pending} className="nav-progress" aria-hidden="true" data-testid="nav-progress" />
  );
}
