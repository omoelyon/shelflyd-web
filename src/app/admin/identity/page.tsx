'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { CheckCircle2, Fingerprint, XCircle } from 'lucide-react';
import { adminIdentityApi, type AdminIdentityCheck } from '@/lib/api/verification';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, getApiError } from '@/lib/utils';

const TABS = [
  { key: 'review', label: 'To review' },
  { key: 'all', label: 'All checks' },
] as const;

const STATUS: Record<AdminIdentityCheck['status'], { label: string; className: string }> = {
  VERIFIED: { label: 'Verified', className: 'bg-emerald-50 text-emerald-700' },
  REVIEW: { label: 'To review', className: 'bg-amber-50 text-amber-700' },
  FAILED: { label: 'Failed', className: 'bg-red-50 text-red-700' },
  REJECTED: { label: 'Rejected', className: 'bg-red-50 text-red-700' },
};

const pct = (n: number | null) => (n == null ? '—' : `${Math.round(n)}%`);

/** Seller ID checks (BVN or NIN with a selfie, by Dojah) that didn't pass cleanly: a person decides. */
export default function AdminIdentityPage() {
  const [show, setShow] = useState<(typeof TABS)[number]['key']>('review');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-identity', show], queryFn: () => adminIdentityApi.list(show), refetchInterval: 30000 });
  const [rejecting, setRejecting] = useState<AdminIdentityCheck | null>(null);
  const [reason, setReason] = useState('');
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin-identity'] });
    qc.invalidateQueries({ queryKey: ['admin-identity-count'] });
  };

  const approve = useMutation({
    mutationFn: (id: number) => adminIdentityApi.approve(id),
    onSuccess: () => { toast.success('Approved. The seller is verified.'); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'Could not approve.')),
  });
  const reject = useMutation({
    mutationFn: ({ id, why }: { id: number; why: string }) => adminIdentityApi.reject(id, why),
    onSuccess: () => { toast.success('Rejected. The seller sees your reason.'); setRejecting(null); setReason(''); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'Could not reject.')),
  });

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="ID checks"
        subtitle="Sellers' BVN or NIN checks that need a person: a name that doesn't match the account, or an ID already used on another account."
      />
      <div className="inline-flex rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={show === t.key} onClick={() => setShow(t.key)}
            className={cn('rounded-lg px-3.5 py-1.5 font-medium', show === t.key ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-40 rounded-2xl" />
      ) : !data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) p-10 text-center text-sm text-(--d-muted) shadow-card-md">
          <Fingerprint className="h-6 w-6" aria-hidden="true" /> {show === 'review' ? 'Nothing to review.' : 'No ID checks yet.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((c) => (
            <div key={c.id} className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
              <div className="flex items-start justify-between gap-3 border-b border-(--d-line) px-5 py-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-(--d-ink)">{c.storeName ?? 'No store yet'}</p>
                  <p className="truncate text-xs text-(--d-muted)">{c.email}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-(--d-muted)">
                  <span className={cn('rounded-full px-2.5 py-0.5 font-medium', STATUS[c.status].className)}>{STATUS[c.status].label}</span>
                  <span>{format(new Date(c.createdAt), 'd MMM, HH:mm')}</span>
                  {c.sandbox && <span className="rounded bg-(--d-muted-bg) px-1.5 py-0.5 font-medium">Test data</span>}
                </div>
              </div>

              {/* The heart of the decision: the account's name next to the government record's. */}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4 text-sm">
                <div>
                  <dt className="text-xs text-(--d-muted)">Name on the account</dt>
                  <dd className="font-medium text-(--d-ink)">{c.accountName || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-(--d-muted)">Name on the {c.idType}</dt>
                  <dd className="font-medium text-(--d-ink)">{c.nameOnRecord || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-(--d-muted)">{c.idType}</dt>
                  <dd className="font-mono text-(--d-ink)">•••••••{c.last4}</dd>
                </div>
                <div>
                  <dt className="text-xs text-(--d-muted)">Name match · face match · live</dt>
                  <dd className="tabular-nums text-(--d-ink)">{pct(c.nameScore)} · {pct(c.faceConfidence)} · {pct(c.liveness)}</dd>
                </div>
              </dl>
              {c.reason && <p className="border-t border-(--d-line) px-5 py-3 text-sm text-(--d-muted)">{c.reason}</p>}

              {c.status === 'REVIEW' && (
                <div className="flex gap-2 border-t border-(--d-line) px-5 py-3">
                  <Button className="flex-1" disabled={approve.isPending} onClick={() => approve.mutate(c.id)}>
                    <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" /> Same person
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => setRejecting(c)}>
                    <XCircle className="mr-1.5 h-4 w-4" aria-hidden="true" /> Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject this ID check?</DialogTitle></DialogHeader>
          <p className="text-sm text-(--d-muted)">The seller sees this reason on their Verify page and can try again.</p>
          <Textarea rows={3} maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="The name on this BVN doesn't match your account. Update your account name, or use your own BVN." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={reject.isPending} onClick={() => rejecting && reject.mutate({ id: rejecting.id, why: reason })}>Reject</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
