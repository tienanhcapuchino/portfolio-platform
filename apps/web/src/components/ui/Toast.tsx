'use client';

import { useSyncExternalStore } from 'react';
import { toastStore } from '@/components/ui/toast-store';

/**
 * The region is always on the page, after the footer (`#live` of the prototype), so that a screen reader reads out the text that is
 * put into it. It takes no visible place until there is a text.
 */
export function Toast() {
  const message = useSyncExternalStore(toastStore.subscribe, toastStore.message, () => '');
  return (
    <div className={message ? 'toast' : 'vh'} role="status" data-testid="toast">
      {message}
    </div>
  );
}
