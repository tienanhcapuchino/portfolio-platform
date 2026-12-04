import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Badge({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-md border border-border px-2.5 py-1 text-xs font-medium text-foreground',
        className,
      )}
      {...props}
    />
  );
}
