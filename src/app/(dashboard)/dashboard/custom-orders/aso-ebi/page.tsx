'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Chip, primaryBtn } from '@/components/features/custom-orders/ui';
import { asoEbiApi, shortDay } from '@/lib/api/custom-orders';
import { formatMoney } from '@/lib/money';

/** The store's aso-ebi groups: one style for a party, with each guest joining and paying for their own outfit. */
export default function AsoEbiGroups() {
  const { data: groups, isLoading } = useQuery({ queryKey: ['aso-ebi'], queryFn: asoEbiApi.list });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-(--d-muted)">Share one link with a wedding party or family. Each guest picks a package, gives measurements and pays for their own outfit.</p>
        <Link href="/dashboard/custom-orders/aso-ebi/new" className={primaryBtn}><Plus className="h-4 w-4" aria-hidden="true" /> New group</Link>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-36 rounded-2xl" /><Skeleton className="h-36 rounded-2xl" /></div>
      ) : !groups?.length ? (
        <div className="rounded-2xl bg-(--d-surface) p-8 text-center shadow-card-md">
          <Users className="mx-auto h-8 w-8 text-(--d-accent)" aria-hidden="true" />
          <p className="mt-3 font-semibold">No aso-ebi groups yet</p>
          <p className="mt-1 text-sm text-(--d-muted)">Set one up for the next wedding, burial or birthday you&apos;re sewing for.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/dashboard/custom-orders/aso-ebi/${g.id}`} className="block space-y-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md transition-shadow hover:shadow-lg focus-visible:ring-2 focus-visible:ring-(--d-accent)">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-(--d-ink)">{g.title}</p>
                    <p className="truncate text-sm text-(--d-muted)">{[g.groupName, g.eventDate && shortDay(g.eventDate), g.code].filter(Boolean).join(' · ')}</p>
                  </div>
                  <Chip tone={g.open ? 'good' : 'neutral'}>{g.open ? 'Open' : 'Closed'}</Chip>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Chip tone="group">{g.stats.expected ? `${g.stats.joined} of ${g.stats.expected} joined` : `${g.stats.joined} joined`}</Chip>
                  <Chip tone={g.stats.paid === g.stats.joined && g.stats.joined > 0 ? 'good' : 'neutral'}>{g.stats.paid} paid</Chip>
                  {g.stats.toConfirm > 0 && <Chip tone="info">{g.stats.toConfirm} to confirm</Chip>}
                </div>
                <p className="text-sm text-(--d-muted)">Received <strong className="text-(--d-ink) tabular-nums">{formatMoney(g.stats.received)}</strong> of {formatMoney(g.stats.due)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
