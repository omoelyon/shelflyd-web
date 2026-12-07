'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, MapPin, Store, UserPlus } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { daysSummary, marketPath, PHASE_TONE_CLASS, phaseBadge } from '@/lib/events';
import { dashboardUrl } from '@/lib/storefront/url';
import { useAuthStore } from '@/stores/auth.store';
import { useHydrated } from '@/components/storefront/use-hydrated';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, getApiError } from '@/lib/utils';

/**
 * One link for every business: a seller already on Shelflyd signs in and applies; a new one creates their account
 * and store first, then lands back on the application.
 */
export default function JoinEvent({ slug }: { slug: string }) {
  const { data: event, isLoading, error } = useQuery({ queryKey: ['event-join', slug], queryFn: () => eventsApi.join(slug), retry: false });
  const { isAuthenticated } = useAuthStore();
  const signedIn = useHydrated() && isAuthenticated;
  const applyPath = `/dashboard/events/${slug}`;

  if (isLoading) {
    return <div className="mx-auto max-w-2xl space-y-4 px-4 py-10"><Skeleton className="h-40 rounded-3xl" /><Skeleton className="h-32 rounded-2xl" /></div>;
  }
  if (!event) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">This event isn&apos;t open on Shelflyd</h1>
        <p className="mt-2 text-sm text-muted-foreground">{getApiError(error, 'Check the link with the organisers.')}</p>
      </div>
    );
  }

  const badge = phaseBadge(event.schedule);

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:py-12">
      <header className="space-y-3">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">Sell at this event</p>
        <h1 className="text-3xl font-bold tracking-tight text-balance">{event.name}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {daysSummary(event.days)}</span>
          {event.venue && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" /> {event.venue}</span>}
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', PHASE_TONE_CLASS[badge.tone])}>{badge.label}</span>
        </div>
        {event.description && <p className="max-w-[65ch] whitespace-pre-line text-muted-foreground">{event.description}</p>}
      </header>

      {!event.acceptingApplications ? (
        <div className="rounded-2xl bg-muted px-5 py-5 text-sm">
          <p className="font-medium">{event.closedReason}</p>
          <Link href={marketPath(slug)} className="mt-2 inline-flex items-center gap-1 text-primary hover:underline">
            See the event market <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      ) : signedIn ? (
        <div className="rounded-2xl border bg-card p-6">
          <p className="font-medium">Apply with your Shelflyd store</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The organisers review each application. Don&apos;t have a store on this account yet? You&apos;ll set one up first.
          </p>
          <a href={dashboardUrl(applyPath)} className={cn(buttonVariants(), 'mt-4')}>Continue to apply <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" /></a>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col rounded-2xl border bg-card p-6">
            <Store className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="mt-3 font-medium">Already selling on Shelflyd?</p>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">Sign in and apply with your store. It takes a minute.</p>
            <a href={dashboardUrl(`/dashboard/login?from=${encodeURIComponent(applyPath)}`)} className={cn(buttonVariants(), 'mt-4')}>Sign in to apply</a>
          </div>
          <div className="flex flex-col rounded-2xl border bg-card p-6">
            <UserPlus className="h-6 w-6 text-primary" aria-hidden="true" />
            <p className="mt-3 font-medium">New to Shelflyd?</p>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">
              Create your account and store. Your application to {event.name} continues right after.
            </p>
            <a href={dashboardUrl(`/auth/register?as=seller&from=${encodeURIComponent(applyPath)}`)} className={cn(buttonVariants({ variant: 'outline' }), 'mt-4')}>
              Create my store
            </a>
          </div>
        </div>
      )}

      {event.applicationsCloseAt && event.acceptingApplications && (
        <p className="text-sm text-muted-foreground">
          Applications close {new Date(event.applicationsCloseAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' })}.
        </p>
      )}
    </div>
  );
}
