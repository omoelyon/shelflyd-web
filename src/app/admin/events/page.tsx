'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarDays, Plus } from 'lucide-react';
import { adminEventsApi, type AdminEventRow } from '@/lib/api/events';
import { daysSummary, marketPath } from '@/lib/events';
import { appUrl, dashboardUrl } from '@/lib/storefront/url';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, getApiError } from '@/lib/utils';

const STATUS: Record<AdminEventRow['status'], { label: string; className: string }> = {
  DRAFT: { label: 'Setting up', className: 'bg-(--d-muted-bg) text-(--d-muted)' },
  LIVE: { label: 'Live', className: 'bg-emerald-50 text-emerald-700' },
  PAUSED: { label: 'Paused', className: 'bg-amber-50 text-amber-700' },
};

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);

/** Events on Shelflyd: create one and invite its organiser; manage organisers; pause one that shouldn't be up. */
export default function AdminEventsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-events'], queryFn: adminEventsApi.list });
  const [creating, setCreating] = useState(false);
  const replace = (row: AdminEventRow) => qc.setQueryData<AdminEventRow[]>(['admin-events'], (all) => all?.map((r) => (r.id === row.id ? row : r)));

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Events"
        subtitle="Markets where several businesses sell. Create one and invite its organiser; they set it up and approve the businesses."
        action={<Button onClick={() => setCreating(true)}><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> New event</Button>}
      />
      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : !data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) p-10 text-center text-sm text-(--d-muted) shadow-card-md">
          <CalendarDays className="h-6 w-6" aria-hidden="true" /> No events yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((e) => <EventCard key={e.id} event={e} onChange={replace} />)}
        </div>
      )}
      <CreateDialog open={creating} onClose={() => setCreating(false)} onCreated={(row) => qc.setQueryData<AdminEventRow[]>(['admin-events'], (all) => [row, ...(all ?? [])])} />
    </div>
  );
}

function EventCard({ event, onChange }: { event: AdminEventRow; onChange: (row: AdminEventRow) => void }) {
  const [email, setEmail] = useState('');
  const run = (label: string) => ({
    onSuccess: (row: AdminEventRow) => { onChange(row); toast.success(label); },
    onError: (e: unknown) => toast.error(getApiError(e, 'That didn’t go through.')),
  });
  const invite = useMutation({ mutationFn: () => adminEventsApi.invite(event.id, email.trim()), ...run('Invite sent.') });
  const cancel = useMutation({ mutationFn: (uuid: string) => adminEventsApi.cancelInvite(event.id, uuid), ...run('Invite cancelled.') });
  const remove = useMutation({ mutationFn: (userId: number) => adminEventsApi.removeOrganiser(event.id, userId), ...run('Organiser removed.') });
  const pause = useMutation({ mutationFn: (paused: boolean) => adminEventsApi.setPaused(event.id, paused), ...run(event.status === 'PAUSED' ? 'Event back up.' : 'Event paused.') });
  const status = STATUS[event.status];

  return (
    <div className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
      <div className="flex items-start justify-between gap-3 border-b border-(--d-line) px-5 py-4">
        <div className="min-w-0">
          <p className="truncate font-semibold text-(--d-ink)">{event.name}</p>
          <p className="text-xs text-(--d-muted)">/events/{event.slug} · {daysSummary(event.days)}</p>
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium', status.className)}>{status.label}</span>
      </div>
      <div className="space-y-4 px-5 py-4 text-sm">
        <p className="tabular-nums text-(--d-muted)">
          {event.counts.applied} to review · {event.counts.approved} approved · {event.counts.listed} in the market
        </p>
        <div>
          <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-(--d-faint)">Organisers</p>
          <ul className="space-y-1.5">
            {event.organisers.map((o) => (
              <li key={o.userId} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-(--d-ink)">{o.name ?? o.email} <span className="text-(--d-muted)">{o.name ? o.email : ''}</span></span>
                <button type="button" className="shrink-0 text-xs text-red-600 hover:underline" disabled={remove.isPending}
                  onClick={() => window.confirm(`Remove ${o.email} as an organiser of ${event.name}?`) && remove.mutate(o.userId)}>Remove</button>
              </li>
            ))}
            {event.invites.map((i) => (
              <li key={i.uuid} className="flex items-center justify-between gap-2 text-(--d-muted)">
                <span className="min-w-0 truncate">{i.email} · {i.expired ? 'invite expired' : 'invited'}</span>
                <button type="button" className="shrink-0 text-xs hover:underline" disabled={cancel.isPending} onClick={() => cancel.mutate(i.uuid)}>Cancel</button>
              </li>
            ))}
            {!event.organisers.length && !event.invites.length && <li className="text-(--d-muted)">No organisers yet.</li>}
          </ul>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (email.trim()) invite.mutate(undefined, { onSuccess: () => setEmail('') }); }}>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Invite an organiser by email" aria-label="Organiser email" className="h-8" />
            <Button type="submit" size="sm" variant="outline" disabled={invite.isPending}>Invite</Button>
          </form>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-(--d-line) px-5 py-3 text-sm">
        <a href={dashboardUrl(`/organiser/${event.slug}`)} className="font-medium text-(--d-accent) hover:underline">Open as organiser</a>
        {event.status === 'LIVE' && <a href={appUrl(marketPath(event.slug))} target="_blank" rel="noreferrer" className="text-(--d-muted) hover:underline">View market</a>}
        <Button variant="outline" size="sm" className="ml-auto" disabled={pause.isPending}
          onClick={() => {
            const next = event.status !== 'PAUSED';
            if (!next || window.confirm(`Pause ${event.name}? Its market and apply link stop working until you unpause it.`)) pause.mutate(next);
          }}>
          {event.status === 'PAUSED' ? 'Unpause' : 'Pause'}
        </Button>
      </div>
    </div>
  );
}

function CreateDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (row: AdminEventRow) => void }) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState('');
  const create = useMutation({
    mutationFn: () => adminEventsApi.create({ name: name.trim(), slug, organiserEmail: email.trim() }),
    onSuccess: (row) => {
      onCreated(row);
      toast.success(`${row.name} created. We’ve emailed the organiser an invite.`);
      setName(''); setSlug(''); setSlugTouched(false); setEmail('');
      onClose();
    },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t create the event.')),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>New event</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
          <label className="block text-sm font-medium">Event name
            <Input className="mt-1.5" value={name} maxLength={120} required placeholder="Anamnesis"
              onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
          </label>
          <label className="block text-sm font-medium">Address
            <div className="mt-1.5 flex items-center gap-1 text-sm text-(--d-muted)">
              <span className="shrink-0">shelflyd.com/events/</span>
              <Input value={slug} maxLength={48} required onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} />
            </div>
            <span className="mt-1 block text-xs font-normal text-(--d-faint)">Can&apos;t be changed later.</span>
          </label>
          <label className="block text-sm font-medium">Organiser&apos;s email
            <Input className="mt-1.5" type="email" value={email} required placeholder="organiser@example.com" onChange={(e) => setEmail(e.target.value)} />
            <span className="mt-1 block text-xs font-normal text-(--d-faint)">They get an invite to set up the event. You can add more organisers later.</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={create.isPending}>{create.isPending ? 'Creating…' : 'Create and invite'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
