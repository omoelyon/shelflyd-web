'use client';

import Link from 'next/link';
import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MessageCircle, Phone, Plus, Ruler } from 'lucide-react';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { measurementsApi, waNumber } from '@/lib/api/custom-orders';
import { primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import SetCard from '@/components/features/custom-orders/set-card';

/** One customer's measurements: the latest of each garment, and every earlier set. */
export default function PersonMeasurementsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const personId = Number(id);
  const { data, isLoading, isError } = useQuery({ queryKey: ['measure-person', personId], queryFn: () => measurementsApi.person(personId), retry: false });

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (isError || !data) return <p className="text-sm text-(--d-muted)">We couldn&apos;t find that customer.</p>;
  const p = data.person;
  const older = data.history.filter((s) => !p.latest.some((l) => l.id === s.id));

  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/dashboard/custom-orders/measurements" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Measurements</Link>
      <PageHeader title={p.name} subtitle={[p.relation ? `${p.relation} of ${p.contactName}` : null, p.phone, p.email].filter(Boolean).join(' · ')} />
      <div className="flex flex-wrap gap-2">
        <Link href={`/dashboard/custom-orders/measurements/take?person=${p.id}`} className={primaryBtn}><Ruler className="h-4 w-4" aria-hidden="true" /> Measure again</Link>
        <Link href={`/dashboard/custom-orders/new?person=${p.id}`} className={secondaryBtn}><Plus className="h-4 w-4" aria-hidden="true" /> New order</Link>
        {p.phone && <a href={`https://wa.me/${waNumber(p.phone)}`} target="_blank" rel="noreferrer" className={secondaryBtn}><MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp</a>}
        {p.phone && <a href={`tel:${p.phone}`} className={secondaryBtn}><Phone className="h-4 w-4" aria-hidden="true" /> Call</a>}
      </div>

      {p.latest.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center text-sm text-(--d-muted)">Not measured yet.</p>
      ) : p.latest.map((s) => <SetCard key={s.id} set={s} />)}

      {older.length > 0 && (
        <details className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
          <summary className="cursor-pointer font-semibold">Earlier measurements ({older.length})</summary>
          <div className="mt-4 space-y-3">{older.map((s) => <SetCard key={s.id} set={s} compact />)}</div>
        </details>
      )}
      <p className="text-xs text-(--d-muted)">{p.claimed ? 'These are in the customer’s Shelflyd account too.' : 'The customer was sent a link to keep these in their own Shelflyd account.'}</p>
    </div>
  );
}
