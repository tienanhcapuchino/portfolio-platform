import type { InputHTMLAttributes, Ref } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
}

/** A shadcn style text field. */
export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
        'aria-[invalid=true]:border-danger',
        className,
      )}
      {...props}
    />
  );
}
