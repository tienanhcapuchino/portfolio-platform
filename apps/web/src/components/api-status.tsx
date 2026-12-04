import type { ApiStatus } from '@/lib/api-status';
import { cn } from '@/lib/utils';

/** Shows one of two states and nothing about the internals. */
export function ApiStatusLine({ status }: { status: ApiStatus }) {
  return (
    <p
      className="flex items-center gap-2 text-sm text-muted-foreground"
      data-testid="api-status"
      data-status={status}
    >
      <span
        aria-hidden="true"
        className={cn('size-2 rounded-full', status === 'operational' ? 'bg-success' : 'bg-danger')}
      />
      API status: {status}
    </p>
  );
}
