'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Mail } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiError } from '@/lib/utils';

/** Who runs the event. Co-organisers are invited by email and get the same access, to this event only. */
export default function OrganiserTeam({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['event-team', slug], queryFn: () => eventsApi.team(slug) });
  const invite = useMutation({
    mutationFn: () => eventsApi.inviteOrganiser(slug, email.trim()),
    onSuccess: (team) => { qc.setQueryData(['event-team', slug], team); toast.success(`Invite sent to ${email.trim()}.`); setEmail(''); },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t send the invite.')),
  });
  const cancel = useMutation({
    mutationFn: (uuid: string) => eventsApi.cancelInvite(slug, uuid),
    onSuccess: (team) => { qc.setQueryData(['event-team', slug], team); toast.success('Invite cancelled.'); },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t cancel the invite.')),
  });

  if (isLoading || !data) return <Skeleton className="h-40 max-w-2xl rounded-2xl" />;

  return (
    <div className="max-w-2xl space-y-6">
      <section className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
        <h2 className="border-b border-(--d-line) px-5 py-4 text-base font-semibold">Organisers</h2>
        <ul className="divide-y divide-(--d-line)">
          {data.organisers.map((o) => (
            <li key={o.userId} className="px-5 py-3 text-sm">
              <p className="font-medium">{o.name ?? o.email}{o.you && <span className="ml-1.5 font-normal text-(--d-faint)">(you)</span>}</p>
              {o.name && <p className="text-(--d-muted)">{o.email}</p>}
            </li>
          ))}
          {data.invites.map((i) => (
            <li key={i.uuid} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{i.email}</p>
                <p className="text-(--d-muted)">{i.expired ? 'Invite expired' : 'Invited, not accepted yet'}</p>
              </div>
              <Button variant="ghost" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate(i.uuid)}>Cancel</Button>
            </li>
          ))}
        </ul>
      </section>

      <form className="space-y-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md" onSubmit={(e) => { e.preventDefault(); if (email.trim()) invite.mutate(); }}>
        <div>
          <h2 className="text-base font-semibold">Invite a co-organiser</h2>
          <p className="mt-0.5 text-sm text-(--d-muted)">They get an email with a link, and the same access as you to this event. They don&apos;t need a store.</p>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-faint)" aria-hidden="true" />
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="pl-9" aria-label="Email address" required />
          </div>
          <Button type="submit" disabled={invite.isPending}>{invite.isPending ? 'Sending…' : 'Send invite'}</Button>
        </div>
      </form>
    </div>
  );
}
