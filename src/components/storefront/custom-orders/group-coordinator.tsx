'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Copy, Share2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { asoEbiApi, shortDay } from '@/lib/api/custom-orders';
import { cn } from '@/lib/utils';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';

/**
 * The coordinator's page (the groom, the family member collecting names): who has joined and paid, and the guest link
 * to pass on. Names only: no phone numbers, amounts or measurements.
 */
export default function GroupCoordinator({ token }: { token: string }) {
  const { slug } = useStorefront();
  const { data: c, isLoading, isError } = useQuery({ queryKey: ['aso-ebi-coordinator', token], queryFn: () => asoEbiApi.coordinator(token), retry: false, refetchInterval: 60_000 });
  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="mx-auto max-w-xl space-y-4 px-4 py-10"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-72 rounded-3xl" /></div>;
  if (isError || !c) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t find that group</h1>
        <p className="mt-2 text-muted-foreground">Ask the store to send you the coordinator link again.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Back to the store</SfLink>
      </div>
    );
  }
  const live = c.guests.filter((x) => !x.cancelled);
  const message = `Join our aso-ebi for ${c.label}${c.joinBy ? `. Pick your package and pay by ${shortDay(c.joinBy)}` : ''}: ${c.joinUrl}`;

  return (
    <div className="mx-auto max-w-xl space-y-5 px-4 pb-16 pt-6 sm:pt-10">
      <div>
        <p className="text-sm font-semibold text-primary">Aso-ebi with {c.storeName}</p>
        <h1 className="mt-1 text-balance text-2xl font-bold sm:text-3xl">{c.label}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{[c.eventDate && shortDay(c.eventDate), c.joinBy && `join and pay by ${shortDay(c.joinBy)}`].filter(Boolean).join(' · ')}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Joined</dt><dd className="text-2xl font-bold tabular-nums">{c.joined}{c.expectedCount ? <span className="text-base font-medium text-muted-foreground"> of {c.expectedCount}</span> : null}</dd></div>
        <div className="rounded-2xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Paid</dt><dd className="text-2xl font-bold tabular-nums">{c.paid}</dd></div>
      </dl>

      {c.open ? (
        <section className="space-y-3 rounded-3xl border border-border p-5">
          <h2 className="font-bold">Invite the others</h2>
          <p className="text-sm text-muted-foreground">Send everyone in the group this link. Each person picks a package, gives their measurements and pays for their own outfit.</p>
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white"><Share2 className="h-4 w-4" aria-hidden="true" /> Share on WhatsApp</a>
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(c.joinUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* shown below */ } }}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold">
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />} {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
          <p className="break-all text-xs text-muted-foreground">{c.joinUrl}</p>
        </section>
      ) : (
        <p className="rounded-2xl bg-muted/50 p-4 text-sm">Joining is closed. Contact {c.storeName} if someone still needs to join.</p>
      )}

      <section className="space-y-2">
        <h2 className="font-bold">Who has joined</h2>
        {live.length === 0 ? <p className="text-sm text-muted-foreground">No one yet. Share the link to get started.</p> : (
          <ul className="divide-y divide-border rounded-3xl border border-border">
            {live.map((x, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{x.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{x.packageName}</p>
                </div>
                <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold',
                  x.paid ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300' : x.saidPaid ? 'bg-sky-500/15 text-sky-900 dark:text-sky-200' : 'bg-amber-500/15 text-amber-900 dark:text-amber-200')}>
                  {x.paid ? 'Paid' : x.saidPaid ? 'Paid, being checked' : 'Not paid'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
