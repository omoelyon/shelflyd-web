'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { daysSummary, PARTICIPANT_STATUS } from '@/lib/events';
import type { ParticipantStatus } from '@/lib/api/events';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** The events this store has applied to sell at, and where each application stands. */
export default function SellerEventsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['my-events'], queryFn: eventsApi.myApplications });

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Events" subtitle="Fairs and markets you've applied to sell at. Organisers share a link to apply." />
      {isLoading ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : !data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) p-10 text-center text-sm text-(--d-muted) shadow-card-md">
          <CalendarDays className="h-6 w-6" aria-hidden="true" />
          <p>No events yet. When an organiser shares a link to sell at their event, apply from it and it shows here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {data.map((e) => {
            const status = PARTICIPANT_STATUS[e.status as ParticipantStatus];
            return (
              <li key={e.slug}>
                <Link href={`/dashboard/events/${e.slug}`} className="flex items-center gap-4 px-5 py-4 hover:bg-(--d-muted-bg)">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-(--d-ink)">{e.name}</p>
                    <p className="text-sm text-(--d-muted)">{daysSummary(e.days)}</p>
                  </div>
                  {status && <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold', status.className)}>{status.label}</span>}
                  <ChevronRight className="h-4 w-4 shrink-0 text-(--d-faint)" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
