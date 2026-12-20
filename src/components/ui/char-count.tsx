import { cn } from '@/lib/utils';

/**
 * "120/1,000" under a text box: muted while there's room, amber near the limit, red past it (the form then refuses
 * to save and says why). Announced politely to screen readers only once it gets close.
 */
export function CharCount({ value, max, className }: { value: string | null | undefined; max: number; className?: string }) {
  const n = value?.length ?? 0;
  const over = n > max;
  const near = !over && n >= max * 0.9;
  return (
    <p
      aria-live={near || over ? 'polite' : 'off'}
      className={cn('text-right text-xs tabular-nums', over ? 'font-medium text-destructive' : near ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground', className)}
    >
      {n.toLocaleString('en-NG')}/{max.toLocaleString('en-NG')}
      {over && <span className="sr-only"> characters: {(n - max).toLocaleString('en-NG')} too many</span>}
    </p>
  );
}
