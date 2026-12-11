'use client';

import { useQuery } from '@tanstack/react-query';
import { CalendarDays, ExternalLink, Mail, Phone, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { businessesApi } from '@/lib/api/businesses';
import { cn } from '@/lib/utils';

const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

const Empty = ({ icon: Icon, children }: { icon: typeof Users; children: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) py-12 text-center text-sm text-(--d-muted) shadow-card-md">
    <Icon className="h-8 w-8" aria-hidden="true" /> {children}
  </div>
);

/** The owner and everyone on the store's team, with their role. */
export function TeamTab({ businessId }: { businessId: number }) {
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-store-team', businessId], queryFn: () => businessesApi.adminTeam(businessId) });
  if (isLoading) return <Skeleton className="h-40 rounded-2xl" />;
  if (isError || !data) return <Empty icon={Users}>We couldn’t load the team.</Empty>;
  return (
    <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
      {data.map((p) => (
        <li key={p.userId} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-(--d-ink)">{p.name || 'No name'}</span>
            <span className="flex flex-wrap gap-x-3 text-xs">
              <a href={`mailto:${p.email}`} className="inline-flex items-center gap-1 text-(--d-accent) hover:underline"><Mail className="h-3 w-3" aria-hidden="true" />{p.email}</a>
              {p.phone && <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1 text-(--d-accent) hover:underline"><Phone className="h-3 w-3" aria-hidden="true" />{p.phone}</a>}
            </span>
          </span>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', p.owner ? 'bg-(--d-accent-soft) text-(--d-accent)' : 'bg-(--d-muted-bg) text-(--d-ink-3)')}>{p.role}</span>
          {p.since && <span className="text-xs text-(--d-faint)">Since {date(p.since)}</span>}
        </li>
      ))}
      {data.length === 1 && <li className="px-5 py-3 text-xs text-(--d-muted)">No team members besides the owner.</li>}
    </ul>
  );
}

const EVENT_STATUS: Record<string, { label: string; tone: string }> = {
  APPLIED: { label: 'Applied', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  APPROVED: { label: 'Approved', tone: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  REJECTED: { label: 'Not approved', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  REMOVED: { label: 'Removed', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  WITHDRAWN: { label: 'Withdrew', tone: 'bg-(--d-muted-bg) text-(--d-ink-3)' },
};

/** The event markets the store has applied to or been added to. */
export function EventsTab({ businessId }: { businessId: number }) {
  const { data, isLoading, isError } = useQuery({ queryKey: ['admin-store-events', businessId], queryFn: () => businessesApi.adminEvents(businessId) });
  if (isLoading) return <Skeleton className="h-40 rounded-2xl" />;
  if (isError || !data) return <Empty icon={CalendarDays}>We couldn’t load the events.</Empty>;
  if (!data.length) return <Empty icon={CalendarDays}>This store hasn’t applied to any events.</Empty>;
  return (
    <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
      {data.map((e) => {
        const status = EVENT_STATUS[e.status] ?? { label: e.status, tone: 'bg-(--d-muted-bg) text-(--d-ink-3)' };
        const first = e.days?.[0]?.date;
        return (
          <li key={e.slug} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-(--d-ink)">{e.name}</span>
              <span className="block text-xs text-(--d-muted)">{first ? `${e.days.length} day${e.days.length === 1 ? '' : 's'} from ${date(first)}` : 'Dates to be announced'}</span>
            </span>
            <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', status.tone)}>{status.label}</span>
            <a href={`/events/${e.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-(--d-accent) hover:underline">
              <ExternalLink className="h-3 w-3" aria-hidden="true" /> Market
            </a>
          </li>
        );
      })}
    </ul>
  );
}
