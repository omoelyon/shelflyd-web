'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import { dayOf, measurementsApi, unitLabel } from '@/lib/api/custom-orders';

/** What a measurements share link opens: someone's latest measurements, read only, until the link expires. */
export default function SharedMeasurementsPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { data, isLoading, isError } = useQuery({ queryKey: ['shared-measurements', token], queryFn: () => measurementsApi.shared(token), retry: false });

  if (isLoading) return <div className="mx-auto max-w-2xl px-4 py-10"><Skeleton className="h-80 rounded-2xl" /></div>;
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">This link has expired</h1>
        <p className="mt-2 text-muted-foreground">Share links work for a week. Ask for a new one.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-10">
      <div>
        <p className="text-sm text-muted-foreground">Shared on Shelflyd · works until {dayOf(data.expiresAt)}</p>
        <h1 className="mt-1 text-2xl font-bold">{data.name}&apos;s measurements</h1>
      </div>
      {data.latest.length === 0 && <p className="text-muted-foreground">No measurements saved yet.</p>}
      {data.latest.map((s) => (
        <section key={s.id} className="space-y-3 rounded-2xl border border-border p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">{s.garment}</h2>
            <p className="text-xs text-muted-foreground">{s.takenBy === 'You' ? 'Self-measured' : `Measured by ${s.takenBy}`} · {dayOf(s.takenAt)} · {unitLabel(s.unit)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {s.values.map((v) => (
              <div key={v.label} className="rounded-xl bg-muted/50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">{v.label}</dt>
                <dd className="text-lg font-bold tabular-nums">{v.value}</dd>
              </div>
            ))}
          </dl>
          {s.notes && <p className="text-sm text-muted-foreground">{s.notes}</p>}
        </section>
      ))}
    </div>
  );
}
