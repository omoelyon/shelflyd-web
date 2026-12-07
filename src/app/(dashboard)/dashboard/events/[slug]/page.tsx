'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, CalendarDays, CheckCircle2, Circle, ExternalLink, MapPin } from 'lucide-react';
import { eventsApi, type SellerEventView } from '@/lib/api/events';
import { daysSummary, dayWithHours, marketPath, PARTICIPANT_STATUS, PHASE_TONE_CLASS, phaseBadge } from '@/lib/events';
import { appUrl } from '@/lib/storefront/url';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn, getApiError } from '@/lib/utils';
import SellerEventOrders from '@/components/features/events/seller-event-orders';
import SellerEventProducts from '@/components/features/events/seller-event-products';

/** A seller's page for one event: what it is, whether their store is ready, and their application. */
export default function SellerEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data, isLoading, error } = useQuery({ queryKey: ['seller-event', slug], queryFn: () => eventsApi.sellerView(slug), retry: false });

  if (isLoading) return <div className="max-w-3xl space-y-4"><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-48 rounded-2xl" /></div>;
  if (!data) {
    return (
      <div className="max-w-md py-16">
        <h1 className="text-lg font-semibold text-(--d-ink)">This event isn&apos;t open on Shelflyd</h1>
        <p className="mt-1 text-sm text-(--d-muted)">{getApiError(error, 'Check the link with the organisers.')}</p>
        <Link href="/dashboard/events" className="mt-4 inline-block text-sm font-medium text-(--d-accent) hover:underline">Your events</Link>
      </div>
    );
  }

  const badge = phaseBadge(data.schedule);
  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/dashboard/events" className="inline-flex items-center gap-1 text-sm text-(--d-muted) hover:text-(--d-ink)">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your events
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-(--d-ink)">{data.name}</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-(--d-muted)">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {daysSummary(data.days)}</span>
          {data.venue && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" /> {data.venue}</span>}
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', PHASE_TONE_CLASS[badge.tone])}>{badge.label}</span>
        </div>
        {data.days.length > 1 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-(--d-muted)">{data.days.map((d) => <li key={d.date}>{dayWithHours(d)}</li>)}</ul>
        )}
        {data.description && <p className="max-w-[65ch] whitespace-pre-line pt-1 text-sm text-(--d-muted)">{data.description}</p>}
      </header>

      <ApplicationCard view={data} />
      {data.application?.status === 'APPROVED' && <SellerEventOrders slug={data.slug} />}
      {(data.application?.status === 'APPROVED' || data.application?.status === 'APPLIED') && (
        <SellerEventProducts slug={data.slug} canEdit={data.owner} />
      )}
      <StoreReadinessCard view={data} />
    </div>
  );
}

function ApplicationCard({ view }: { view: SellerEventView }) {
  const qc = useQueryClient();
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const app = view.application;
  const refresh = (next: SellerEventView) => {
    qc.setQueryData(['seller-event', view.slug], next);
    qc.invalidateQueries({ queryKey: ['my-events'] });
  };
  const apply = useMutation({
    mutationFn: () => eventsApi.apply(view.slug, note, consent),
    onSuccess: (next) => { refresh(next); toast.success('Application sent. The organisers will get back to you by email.'); },
    onError: (e) => toast.error(getApiError(e, 'Your application didn’t go through. Try again.')),
  });
  const withdraw = useMutation({
    mutationFn: () => eventsApi.withdraw(view.slug),
    onSuccess: (next) => { refresh(next); toast.success('You’ve withdrawn from the event.'); },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t withdraw. Try again.')),
  });

  const canApplyAgain = !app || app.status === 'REJECTED' || app.status === 'WITHDRAWN';

  return (
    <section aria-labelledby="application-title" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="application-title" className="text-base font-semibold text-(--d-ink)">Your application</h2>
        {app && <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', PARTICIPANT_STATUS[app.status].className)}>{PARTICIPANT_STATUS[app.status].label}</span>}
      </div>

      {app && (
        <div className="mt-3 space-y-2 text-sm text-(--d-muted)">
          {app.status === 'APPLIED' && <p>Sent {new Date(app.appliedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}. The organisers will email you when they decide.</p>}
          {app.status === 'APPROVED' && (
            <p>
              {app.addedByOrganiser ? 'The organisers added your store.' : 'You’re in.'}{' '}
              {view.store.readyToSell ? 'Attendees can see your store in the event market.' : 'Your store shows in the event market once it’s ready to sell (below).'}{' '}
              <a href={appUrl(marketPath(view.slug))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-(--d-accent) hover:underline">
                See the market <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </p>
          )}
          {(app.status === 'REJECTED' || app.status === 'REMOVED') && (
            <p>{app.status === 'REJECTED' ? 'The organisers didn’t approve your store this time.' : 'The organisers removed your store from the event.'}{app.reason ? ` Their note: “${app.reason}”` : ''}</p>
          )}
          {app.status === 'WITHDRAWN' && <p>You withdrew from this event.</p>}
          {app.note && app.status === 'APPLIED' && <p className="italic">Your note: “{app.note}”</p>}
        </div>
      )}

      {(app?.status === 'APPLIED' || app?.status === 'APPROVED') && view.owner && (
        <Button variant="outline" size="sm" className="mt-4" disabled={withdraw.isPending}
          onClick={() => { if (window.confirm(`Withdraw ${view.store.name} from ${view.name}?`)) withdraw.mutate(); }}>
          Withdraw
        </Button>
      )}

      {canApplyAgain && (
        !view.acceptingApplications ? (
          <p className="mt-3 text-sm text-(--d-muted)">{view.closedReason}</p>
        ) : !view.owner ? (
          <p className="mt-3 text-sm text-(--d-muted)">Only the store&apos;s owner can apply to sell at an event.</p>
        ) : (
          <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); if (consent) apply.mutate(); }}>
            <p className="text-sm text-(--d-muted)">Apply with <span className="font-medium text-(--d-ink)">{view.store.name}</span>. The organisers review each application.</p>
            <div>
              <label htmlFor="event-note" className="mb-1.5 block text-sm font-medium text-(--d-ink)">A note for the organisers <span className="font-normal text-(--d-faint)">(optional)</span></label>
              <Textarea id="event-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="What you'll be selling, and anything they should know (stall size, power…)" />
            </div>
            <label className="flex gap-3 text-sm text-(--d-muted)">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-(--d-accent)" />
              <span>I agree that the {view.name} organisers can see my store&apos;s details, contact details and how it does at the event (orders and sales made through the event market).</span>
            </label>
            <Button type="submit" disabled={!consent || apply.isPending}>{apply.isPending ? 'Sending…' : app ? 'Apply again' : 'Apply to sell'}</Button>
          </form>
        )
      )}
    </section>
  );
}

function StoreReadinessCard({ view }: { view: SellerEventView }) {
  const { store } = view;
  const steps = [
    { done: store.productCount > 0, label: store.productCount > 0 ? `${store.productCount} ${store.productCount === 1 ? 'product' : 'products'} on sale` : 'Add at least one product', href: '/dashboard/products' },
    { done: store.readyToSell, label: store.readyToSell ? 'Customers can order and pay' : 'Finish setting up your store so customers can pay you', href: '/dashboard' },
  ];
  return (
    <section aria-labelledby="ready-title" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <h2 id="ready-title" className="text-base font-semibold text-(--d-ink)">Ready for the market?</h2>
      <p className="mt-1 text-sm text-(--d-muted)">Attendees see your store once you&apos;re approved and it&apos;s ready to sell. You can apply before it is.</p>
      <ul className="mt-4 space-y-2.5">
        {steps.map((s) => (
          <li key={s.label} className="flex items-center gap-3 text-sm">
            {s.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> : <Circle className="h-5 w-5 shrink-0 text-(--d-faint)" aria-hidden="true" />}
            {s.done ? <span className="text-(--d-ink)">{s.label}</span> : <Link href={s.href} className="font-medium text-(--d-accent) hover:underline">{s.label}</Link>}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-(--d-faint) tabular-nums">Store setup: {store.setupCompleted} of {store.setupTotal} steps done</p>
    </section>
  );
}
