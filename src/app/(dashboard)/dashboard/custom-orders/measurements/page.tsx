'use client';

import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ruler, Search } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { dayOf, measurementsApi } from '@/lib/api/custom-orders';
import { Avatar, inputCls, primaryBtn } from '@/components/features/custom-orders/ui';
import { cn } from '@/lib/utils';

/** Everyone the store has measured, or who shared their measurements with it. */
export default function MeasurementsPage() {
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim());
  const { data: people, isLoading } = useQuery({ queryKey: ['measure-people', q], queryFn: () => measurementsApi.people(q) });

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 sm:max-w-sm">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-muted)" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, phone or email" className={cn(inputCls, 'pl-9')} />
        </label>
        <Link href="/dashboard/custom-orders/measurements/take" className={primaryBtn}><Ruler className="h-4 w-4" aria-hidden="true" /> Take measurements</Link>
      </div>

      {isLoading ? <Skeleton className="h-64 rounded-2xl" /> : (people ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center text-sm text-(--d-muted)">
          {q ? 'No one matches that search.' : 'No one measured yet. Measurements you take go into the customer’s Shelflyd account, and you can always see and update them here.'}
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {(people ?? []).map((p) => (
            <li key={p.id}>
              <Link href={`/dashboard/custom-orders/measurements/${p.id}`} className="flex items-center gap-3 p-4 hover:bg-(--d-surface-2)">
                <Avatar name={p.name} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}{p.relation ? ` · ${p.relation.toLowerCase()} of ${p.contactName}` : ''}</span>
                  <span className="block truncate text-sm text-(--d-muted)">
                    {p.latest.length ? p.latest.map((s) => s.garment).join(', ') : 'Not measured yet'}
                    {p.lastMeasured ? ` · ${dayOf(p.lastMeasured)}` : ''}
                  </span>
                </span>
                {!p.claimed && <span className="hidden text-xs text-(--d-muted) sm:inline">No account yet</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
