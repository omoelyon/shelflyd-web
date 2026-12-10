'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Circle, ExternalLink } from 'lucide-react';
import { eventsApi, type OrganiserEvent } from '@/lib/api/events';
import { joinPath, marketPath, shareUrl } from '@/lib/events';
import { Button } from '@/components/ui/button';
import { cn, getApiError } from '@/lib/utils';
import CopyLink from './copy-link';
import QrDownload from './qr-download';

type Tab = 'overview' | 'businesses' | 'details' | 'organisers';

/** Where the event stands: the setup checklist, the numbers, and the two links to share. */
export default function OrganiserOverview({ event, go }: { event: OrganiserEvent; go: (tab: Tab) => void }) {
  const qc = useQueryClient();
  const publish = useMutation({
    mutationFn: () => eventsApi.publish(event.slug),
    onSuccess: (next) => {
      qc.setQueryData(['organiser-event', event.slug], next);
      toast.success('Your event is live. Share the links below.');
    },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t publish the event.')),
  });

  const live = event.status === 'LIVE';
  const steps: { done: boolean; label: string; tab?: Tab; optional?: boolean }[] = [
    { done: event.days.length > 0, label: 'Add the event’s days and times', tab: 'details' },
    { done: !!event.venue, label: 'Add the venue', tab: 'details' },
    { done: !!event.description && !!event.bannerUrl, label: 'Add a description and banner', tab: 'details', optional: true },
    { done: live, label: 'Publish the event' },
    { done: event.applicationsOpen, label: 'Open applications for businesses', tab: 'details' },
  ];
  const canPublish = event.days.length > 0 && !!event.venue;

  const market = shareUrl(marketPath(event.slug));
  const join = shareUrl(joinPath(event.slug));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6">
        <section aria-label="Numbers" data-tour="event-numbers" className="grid grid-cols-3 gap-3">
          <Stat label="To review" value={event.counts.applied} onClick={() => go('businesses')} highlight={event.counts.applied > 0} />
          <Stat label="Approved" value={event.counts.approved} onClick={() => go('businesses')} />
          <Stat label="In the market" value={event.counts.listed} hint="Approved and ready to sell" onClick={() => go('businesses')} />
        </section>

        <section aria-labelledby="links-title" data-tour="event-links" className="space-y-5 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
          <h2 id="links-title" className="text-base font-semibold">Links to share</h2>
          {!live && (
            <p className="rounded-xl bg-(--d-muted-bg) px-4 py-3 text-sm text-(--d-muted)">
              These links start working when you publish the event.
            </p>
          )}
          <LinkBlock
            title="For businesses: apply to sell"
            text="Share with businesses that want to sell at the event. Those already on Shelflyd sign in and apply; new ones create a store first."
            url={join}
            qrName={`${event.slug}-apply-qr.png`}
            disabled={!live}
          />
          <LinkBlock
            title="For attendees: the event market"
            text="Put this on posters, tickets and social media. Attendees browse every approved business and their products."
            url={market}
            qrName={`${event.slug}-market-qr.png`}
            disabled={!live}
          />
        </section>
      </div>

      <aside aria-labelledby="checklist-title" data-tour="event-checklist" className="h-fit rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
        <h2 id="checklist-title" className="text-base font-semibold">Get your event ready</h2>
        <ul className="mt-4 space-y-3">
          {steps.map((s) => (
            <li key={s.label} className="flex items-start gap-3 text-sm">
              {s.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-(--d-faint)" aria-hidden="true" />}
              <span className={cn(s.done ? 'text-(--d-muted) line-through decoration-(--d-faint)' : 'text-(--d-ink)')}>
                {s.tab && !s.done ? <button type="button" onClick={() => go(s.tab!)} className="text-left font-medium text-(--d-accent) hover:underline">{s.label}</button> : s.label}
                {s.optional && !s.done && <span className="ml-1 text-(--d-faint)">(optional)</span>}
              </span>
            </li>
          ))}
        </ul>
        {event.status === 'DRAFT' && (
          <Button className="mt-5 w-full" disabled={!canPublish || publish.isPending} onClick={() => publish.mutate()}>
            {publish.isPending ? 'Publishing…' : 'Publish the event'}
          </Button>
        )}
        {event.status === 'DRAFT' && !canPublish && <p className="mt-2 text-xs text-(--d-faint)">Add the days and venue to publish.</p>}
        {event.status === 'PAUSED' && (
          <p className="mt-4 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
            Shelflyd has paused this event, so its links don&apos;t work. Contact Shelflyd support.
          </p>
        )}
        {live && (
          <a href={market} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-(--d-accent) hover:underline">
            Open the market <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </aside>
    </div>
  );
}

function Stat({ label, value, hint, onClick, highlight }: { label: string; value: number; hint?: string; onClick: () => void; highlight?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={cn('rounded-2xl bg-(--d-surface) p-4 text-left shadow-card-md transition-colors hover:bg-(--d-muted-bg)', highlight && 'ring-2 ring-amber-400/60')}>
      <span className="block text-2xl font-bold tabular-nums">{value}</span>
      <span className="block text-sm text-(--d-muted)">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-(--d-faint)">{hint}</span>}
    </button>
  );
}

function LinkBlock({ title, text, url, qrName, disabled }: { title: string; text: string; url: string; qrName: string; disabled: boolean }) {
  return (
    <div className={cn('space-y-3', disabled && 'opacity-60')}>
      <div>
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="mt-0.5 text-sm text-(--d-muted)">{text}</p>
      </div>
      <CopyLink url={url} />
      <QrDownload url={url} filename={qrName} label={title} />
    </div>
  );
}
