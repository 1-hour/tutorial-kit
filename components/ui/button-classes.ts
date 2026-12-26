import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white hover:bg-primary/90',
  secondary: 'border bg-background text-foreground hover:bg-muted',
  ghost: 'text-foreground hover:bg-muted',
};

/** Shared, framework-independent classes for link and button calls to action. */
export function buttonClasses({
  variant = 'primary',
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
} = {}) {
  return cn(
    'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    className,
  );
}
