'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Mail, Phone, Plus, Search, ShieldCheck, Store, XCircle } from 'lucide-react';
import { eventsApi, type OrganiserEvent, type Participant, type ParticipantStatus } from '@/lib/api/events';
import { PARTICIPANT_STATUS } from '@/lib/events';
import { storefrontUrl } from '@/lib/storefront/url';
import BusinessAvatar from '@/components/layout/business-avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, getApiError } from '@/lib/utils';

const FILTERS = [
  { key: 'review', label: 'To review', match: (s: ParticipantStatus) => s === 'APPLIED' },
  { key: 'approved', label: 'Approved', match: (s: ParticipantStatus) => s === 'APPROVED' },
  { key: 'all', label: 'All', match: () => true },
] as const;

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Every business that wants to sell at the event: who they are, how ready, and the organisers' decision. */
export default function OrganiserBusinesses({ event }: { event: OrganiserEvent }) {
  const qc = useQueryClient();
  const slug = event.slug;
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>(event.counts.applied > 0 ? 'review' : 'all');
  const [deciding, setDeciding] = useState<{ p: Participant; action: 'reject' | 'remove' } | null>(null);
  const [reason, setReason] = useState('');
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ['event-participants', slug], queryFn: () => eventsApi.participants(slug), refetchInterval: 60_000 });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['event-participants', slug] });
    qc.invalidateQueries({ queryKey: ['organiser-event', slug] });
  };
  const approve = useMutation({
    mutationFn: (p: Participant) => eventsApi.approve(slug, p.uuid),
    onSuccess: (_, p) => { toast.success(`${p.businessName} is in. We’ve emailed them.`); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t approve.')),
  });
  const decide = useMutation({
    mutationFn: ({ p, action }: { p: Participant; action: 'reject' | 'remove' }) =>
      action === 'reject' ? eventsApi.reject(slug, p.uuid, reason) : eventsApi.remove(slug, p.uuid, reason),
    onSuccess: (_, { p, action }) => {
      toast.success(action === 'reject' ? `${p.businessName} wasn’t approved. We’ve let them know.` : `${p.businessName} was removed from the event.`);
      setDeciding(null);
      setReason('');
      refresh();
    },
    onError: (e) => toast.error(getApiError(e, 'That didn’t go through.')),
  });

  const rows = (data ?? []).filter((p) => FILTERS.find((f) => f.key === filter)!.match(p.status));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist" aria-label="Show">
          {FILTERS.map((f) => {
            const count = (data ?? []).filter((p) => f.match(p.status)).length;
            return (
              <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
                className={cn('rounded-lg px-3.5 py-1.5 font-medium', filter === f.key ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
                {f.label} <span className="tabular-nums text-(--d-faint)">{count}</span>
              </button>
            );
          })}
        </div>
        <Button variant="outline" onClick={() => setAdding(true)}><Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Add a business</Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : rows.length === 0 ? (
        <div className="rounded-2xl bg-(--d-surface) p-10 text-center text-sm text-(--d-muted) shadow-card-md">
          {filter === 'review' ? 'Nothing to review right now.' : filter === 'approved' ? 'No businesses approved yet.' : 'No businesses have applied yet. Share the apply link from Overview.'}
        </div>
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {rows.map((p) => (
            <ParticipantCard key={p.uuid} p={p}
              onApprove={() => approve.mutate(p)} approving={approve.isPending && approve.variables?.uuid === p.uuid}
              onReject={() => setDeciding({ p, action: 'reject' })} onRemove={() => setDeciding({ p, action: 'remove' })} />
          ))}
        </ul>
      )}

      <Dialog open={!!deciding} onOpenChange={(o) => { if (!o) { setDeciding(null); setReason(''); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{deciding?.action === 'reject' ? `Don’t approve ${deciding?.p.businessName}?` : `Remove ${deciding?.p.businessName} from the event?`}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-(--d-muted)">
            {deciding?.action === 'reject'
              ? 'They’re emailed with your note and can apply again while applications are open. Their Shelflyd store isn’t affected.'
              : 'Their store leaves the event market straight away, and they’re emailed with your note. Their Shelflyd store isn’t affected.'}
          </p>
          <Textarea rows={3} maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="A short note for the business (optional)" aria-label="Note for the business" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeciding(null)}>Cancel</Button>
            <Button variant="destructive" disabled={decide.isPending} onClick={() => deciding && decide.mutate(deciding)}>
              {deciding?.action === 'reject' ? 'Don’t approve' : 'Remove'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AddBusinessDialog slug={slug} open={adding} onClose={() => setAdding(false)} onAdded={refresh} />
    </div>
  );
}

function ParticipantCard({ p, onApprove, approving, onReject, onRemove }: {
  p: Participant; onApprove: () => void; approving: boolean; onReject: () => void; onRemove: () => void;
}) {
  const status = PARTICIPANT_STATUS[p.status];
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
      <div className="flex items-start gap-3 border-b border-(--d-line) px-5 py-4">
        <BusinessAvatar business={{ name: p.businessName, logo: p.logo, themeColor: null }} size={40} />
        <div className="min-w-0 flex-1">
          <a href={storefrontUrl(p.businessSlug)} target="_blank" rel="noreferrer" className="block truncate font-semibold hover:underline">{p.businessName}</a>
          <p className="text-xs text-(--d-muted)">
            {p.newToShelflyd ? <span className="font-medium text-sky-700 dark:text-sky-300">New to Shelflyd</span> : `On Shelflyd since ${fmtDate(p.onShelflydSince)}`}
            {' · '}{p.addedByOrganiser ? `Added ${fmtDate(p.appliedAt)}` : `Applied ${fmtDate(p.appliedAt)}`}
          </p>
        </div>
        <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold', status.className)}>{status.label}</span>
      </div>

      <div className="flex-1 space-y-3 px-5 py-4 text-sm">
        <div className="space-y-1 text-(--d-muted)">
          {p.ownerName && <p className="text-(--d-ink)">{p.ownerName}</p>}
          {p.ownerEmail && <p className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" aria-hidden="true" /> <a href={`mailto:${p.ownerEmail}`} className="hover:underline">{p.ownerEmail}</a></p>}
          {p.ownerPhone && <p className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" aria-hidden="true" /> <a href={`tel:${p.ownerPhone}`} className="hover:underline">{p.ownerPhone}</a></p>}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <Check ok={p.readyToSell} yes="Ready to sell" no={p.productCount === 0 ? 'No products yet' : 'Store setup not finished'} />
          <Check ok={p.emailVerified} yes="Email confirmed" no="Email not confirmed" />
          {p.idChecked && <Check ok yes="ID checked" no="" />}
        </div>
        <p className="text-xs text-(--d-faint) tabular-nums">
          {p.productCount} {p.productCount === 1 ? 'product' : 'products'} · store setup {p.setupCompleted} of {p.setupTotal}
          {p.status === 'APPROVED' && (p.listed ? ' · showing in the market' : ' · not in the market until ready to sell')}
        </p>

        {p.note && <p className="rounded-xl bg-(--d-muted-bg) px-3.5 py-2.5 text-(--d-ink)">“{p.note}”</p>}
        {p.reason && (p.status === 'REJECTED' || p.status === 'REMOVED') && <p className="text-xs text-(--d-muted)">Your note to them: “{p.reason}”</p>}
      </div>

      {(p.status === 'APPLIED' || p.status === 'APPROVED' || p.status === 'REJECTED' || p.status === 'REMOVED') && (
        <div className="flex gap-2 border-t border-(--d-line) px-5 py-3">
          {p.status === 'APPLIED' && (
            <>
              <Button className="flex-1" disabled={approving} onClick={onApprove}><CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" /> Approve</Button>
              <Button variant="outline" className="flex-1" onClick={onReject}><XCircle className="mr-1.5 h-4 w-4" aria-hidden="true" /> Don&apos;t approve</Button>
            </>
          )}
          {p.status === 'APPROVED' && <Button variant="outline" size="sm" onClick={onRemove}>Remove from event</Button>}
          {(p.status === 'REJECTED' || p.status === 'REMOVED') && (
            <Button variant="outline" size="sm" disabled={approving} onClick={onApprove}>Approve after all</Button>
          )}
        </div>
      )}
    </li>
  );
}

function Check({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
      ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300')}>
      {ok ? <ShieldCheck className="h-3 w-3" aria-hidden="true" /> : <Store className="h-3 w-3" aria-hidden="true" />}
      {ok ? yes : no}
    </span>
  );
}

/** Find a business already on Shelflyd by name and add it straight away, without it applying. */
function AddBusinessDialog({ slug, open, onClose, onAdded }: { slug: string; open: boolean; onClose: () => void; onAdded: () => void }) {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);
  const { data, isFetching } = useQuery({
    queryKey: ['event-business-search', slug, q],
    queryFn: () => eventsApi.searchBusinesses(slug, q),
    enabled: open && q.length >= 2,
  });
  const add = useMutation({
    mutationFn: (businessId: number) => eventsApi.addBusiness(slug, businessId),
    onSuccess: () => { toast.success('Added. We’ve emailed the business.'); onAdded(); onClose(); setSearch(''); },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t add that business.')),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Add a business</DialogTitle></DialogHeader>
        <p className="text-sm text-(--d-muted)">For a business already on Shelflyd. It&apos;s approved straight away and emailed. New businesses use the apply link.</p>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-faint)" aria-hidden="true" />
          <Input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Business name" className="pl-9" aria-label="Business name" />
        </div>
        <ul className="max-h-72 space-y-1 overflow-y-auto">
          {q.length >= 2 && !isFetching && data?.length === 0 && <li className="px-2 py-3 text-sm text-(--d-muted)">No business called “{q}” on Shelflyd.</li>}
          {data?.map((b) => {
            const taking = b.participantStatus === 'APPROVED';
            return (
              <li key={b.businessId} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-(--d-muted-bg)">
                <BusinessAvatar business={{ name: b.name, logo: b.logo, themeColor: null }} size={32} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{b.name}</span>
                {taking ? (
                  <span className="text-xs text-(--d-muted)">Already in</span>
                ) : (
                  <Button size="sm" variant="outline" disabled={add.isPending} onClick={() => add.mutate(b.businessId)}>Add</Button>
                )}
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
