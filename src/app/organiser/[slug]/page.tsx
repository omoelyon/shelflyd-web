'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { daysSummary, PHASE_TONE_CLASS, phaseBadge } from '@/lib/events';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, getApiError } from '@/lib/utils';
import OrganiserOverview from '@/components/features/events/organiser-overview';
import OrganiserBusinesses from '@/components/features/events/organiser-businesses';
import OrganiserDetails from '@/components/features/events/organiser-details';
import OrganiserTeam from '@/components/features/events/organiser-team';
import OrganiserSales from '@/components/features/events/organiser-sales';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'businesses', label: 'Businesses' },
  { key: 'sales', label: 'Sales' },
  { key: 'details', label: 'Event details' },
  { key: 'organisers', label: 'Organisers' },
] as const;
type Tab = (typeof TABS)[number]['key'];

const STATUS: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Not published', className: 'bg-(--d-muted-bg) text-(--d-muted)' },
  LIVE: { label: 'Live', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  PAUSED: { label: 'Paused by Shelflyd', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
};

/** One event's dashboard for its organisers. */
export default function OrganiserEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === 'undefined') return 'overview';
    const t = new URLSearchParams(window.location.search).get('tab');
    return TABS.some((x) => x.key === t) ? (t as Tab) : 'overview';
  });
  const { data: event, isLoading, error } = useQuery({ queryKey: ['organiser-event', slug], queryFn: () => eventsApi.organiserEvent(slug), retry: false });

  const go = (next: Tab) => {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', next);
    window.history.replaceState(null, '', url);
    window.scrollTo({ top: 0 });
  };

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>;
  if (!event) {
    return (
      <div className="max-w-md py-16">
        <h1 className="text-lg font-semibold">Event not found</h1>
        <p className="mt-1 text-sm text-(--d-muted)">{getApiError(error, 'You may not be an organiser of this event.')}</p>
        <Link href="/organiser" className="mt-4 inline-block text-sm font-medium text-(--d-accent) hover:underline">Your events</Link>
      </div>
    );
  }

  const badge = phaseBadge(event.schedule);
  const status = STATUS[event.status];

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link href="/organiser" className="inline-flex items-center gap-1 text-sm text-(--d-muted) hover:text-(--d-ink)">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your events
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{event.name}</h1>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', status.className)}>{status.label}</span>
          {event.status === 'LIVE' && <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', PHASE_TONE_CLASS[badge.tone])}>{badge.label}</span>}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-(--d-muted)">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {daysSummary(event.days)}</span>
          {event.venue && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" /> {event.venue}</span>}
        </div>
      </div>

      <nav className="-mx-4 overflow-x-auto px-4" aria-label="Event sections">
        <div className="inline-flex gap-1 rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)} data-tour={`event-tab-${t.key}`}
              className={cn('whitespace-nowrap rounded-lg px-3.5 py-1.5 font-medium', tab === t.key ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted) hover:text-(--d-ink)')}>
              {t.label}
              {t.key === 'businesses' && event.counts.applied > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">{event.counts.applied}</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      {tab === 'overview' && <OrganiserOverview event={event} go={go} />}
      {tab === 'businesses' && <OrganiserBusinesses event={event} />}
      {tab === 'sales' && <OrganiserSales event={event} />}
      {tab === 'details' && <OrganiserDetails key={JSON.stringify(event.days) + event.name} event={event} />}
      {tab === 'organisers' && <OrganiserTeam slug={slug} />}
    </div>
  );
}
