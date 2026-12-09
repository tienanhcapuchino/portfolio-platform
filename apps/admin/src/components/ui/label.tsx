import type { LabelHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/** A shadcn style label; the caller always sets htmlFor. */
export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('text-sm font-medium text-foreground', className)} {...props} />;
}
