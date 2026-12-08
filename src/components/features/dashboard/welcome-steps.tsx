'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A brand-new seller's first run: register → add a product → say how customers pay → share the link. Each page of the
 * run carries ?welcome=1 so it shows where they are, and sends them on to the next step when they finish.
 */
export const WELCOME_STEPS = ['Add a product', 'Let customers pay you', 'Share your link'] as const;

/** Whether this page was opened as part of the welcome run. Dashboard pages render only in the browser. */
export function isWelcomeRun(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('welcome') === '1';
}

/** Where a seller says how customers pay them: bank details while online payments are off, else a payout account. */
export function paymentSetupHref(transferOnly: boolean, welcome = false): string {
  return `${transferOnly ? '/dashboard/settings/bank-transfer' : '/dashboard/settings/payout'}${welcome ? '?welcome=1' : ''}`;
}

export function WelcomeSteps({ current, text, skipHref }: { current: 1 | 2 | 3; text: string; skipHref?: string }) {
  return (
    <section aria-label="Getting your store ready" className="rounded-2xl border border-(--d-accent)/30 bg-(--d-accent)/5 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-(--d-accent)">Three steps to your first sale</p>
        {skipHref && (
          <Link href={skipHref} className="text-xs font-medium text-(--d-muted) hover:text-(--d-ink) hover:underline">
            Skip this step
          </Link>
        )}
      </div>
      <ol className="mt-3 grid gap-2 sm:grid-cols-3">
        {WELCOME_STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < current;
          const here = n === current;
          return (
            <li
              key={label}
              aria-current={here ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 rounded-xl px-3 py-2 text-sm',
                here ? 'bg-(--d-surface) font-semibold text-(--d-ink) shadow-card-md' : done ? 'text-(--d-ink)' : 'text-(--d-muted)',
              )}
            >
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  done ? 'bg-emerald-500 text-white' : here ? 'bg-(--d-accent) text-white' : 'bg-(--d-muted-bg) text-(--d-muted)',
                )}
              >
                {done ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : n}
              </span>
              {label}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-(--d-ink)">{text}</p>
    </section>
  );
}
