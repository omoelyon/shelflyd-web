'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ChevronRight } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { daysSummary } from '@/lib/events';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';

const STATUS_LABEL: Record<string, string> = { DRAFT: 'Setting up', LIVE: 'Live', PAUSED: 'Paused by Shelflyd' };

/** The events this person organises. With just one, go straight to it. */
export default function OrganiserHome() {
  const router = useRouter();
  const { data, isLoading } = useQuery({ queryKey: ['organised-events'], queryFn: eventsApi.organised });

  useEffect(() => {
    if (data?.length === 1) router.replace(`/organiser/${data[0].slug}`);
  }, [data, router]);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Your events" subtitle="The events you organise on Shelflyd." />
      {isLoading || data?.length === 1 ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : !data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) p-10 text-center text-sm text-(--d-muted) shadow-card-md">
          <CalendarDays className="h-6 w-6" aria-hidden="true" />
          <p>You don&apos;t organise any events yet. Shelflyd sends organisers an invite by email.</p>
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {data.map((e) => (
            <li key={e.slug}>
              <Link href={`/organiser/${e.slug}`} className="flex items-center gap-4 px-5 py-4 hover:bg-(--d-muted-bg)">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{e.name}</p>
                  <p className="text-sm text-(--d-muted)">{daysSummary(e.days)}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-(--d-muted)">{STATUS_LABEL[e.status] ?? e.status}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-(--d-faint)" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
