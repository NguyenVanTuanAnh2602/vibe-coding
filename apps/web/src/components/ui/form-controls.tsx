import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/format';

const controlBaseClasses =
  'flex w-full rounded-lg border border-input bg-white px-3.5 py-2.5 text-base text-zinc-950 transition-colors placeholder:text-zinc-500 hover:border-zinc-500 focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/15 focus-visible:ring-offset-0 aria-[invalid=true]:border-primary disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-500 sm:text-sm';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(controlBaseClasses, 'h-11', className)} {...props} />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(controlBaseClasses, 'min-h-[104px] resize-y', className)}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <span className="relative block">
    <select
      ref={ref}
      className={cn(
        controlBaseClasses,
        'h-11 cursor-pointer appearance-none truncate py-0 pr-10',
        className,
      )}
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600"
      aria-hidden="true"
    />
  </span>
));
Select.displayName = 'Select';

export function Label({
  className,
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn('mb-1.5 block text-sm font-medium text-zinc-800', className)} {...props}>
      {children}
      {required ? (
        <span className="ml-1 text-primary" aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}

export function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-[13px] text-destructive">
      {message}
    </p>
  );
}
