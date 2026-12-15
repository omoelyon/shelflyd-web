'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { CheckCircle2, FileText, Landmark, XCircle } from 'lucide-react';
import { platformPaymentsApi, type PlatformPaymentRow } from '@/lib/api/platform-payments';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, getApiError } from '@/lib/utils';

const naira = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`;
const PURPOSE: Record<string, string> = { SHOP_BUILD: 'AI website build', DOMAIN: 'Domain', AI_CREDIT: 'AI credit', REFUND_REPAYMENT: 'Refund repayment' };
const TABS = [
  { key: 'awaiting', label: 'To confirm' },
  { key: 'unpaid', label: 'No receipt yet' },
  { key: 'decided', label: 'Done' },
] as const;

/** Sellers paying Shelflyd by transfer into the company account: check the bank, then confirm or reject. */
export default function AdminPlatformPaymentsPage() {
  const [show, setShow] = useState<(typeof TABS)[number]['key']>('awaiting');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-platform-payments', show], queryFn: () => platformPaymentsApi.adminList(show), refetchInterval: 30000 });
  const [rejecting, setRejecting] = useState<PlatformPaymentRow | null>(null);
  const [reason, setReason] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-platform-payments'] });

  const confirm = useMutation({
    mutationFn: (ref: string) => platformPaymentsApi.confirm(ref),
    onSuccess: () => { toast.success('Confirmed. The purchase is going ahead.'); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'Could not confirm.')),
  });
  const reject = useMutation({
    mutationFn: ({ ref, why }: { ref: string; why: string }) => platformPaymentsApi.reject(ref, why),
    onSuccess: () => { toast.success('Rejected. The seller has been told why.'); setRejecting(null); setReason(''); refresh(); },
    onError: (e) => toast.error(getApiError(e, 'Could not reject.')),
  });

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Platform payments" subtitle="Sellers paying Shelflyd by bank transfer. Check the company account before confirming." />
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
          <Landmark className="h-6 w-6" /> Nothing here.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((p) => (
            <div key={p.reference} className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
              <div className="flex items-start justify-between gap-3 border-b border-(--d-line) px-5 py-4">
                <div className="min-w-0">
                  <p className="text-xl font-bold tabular-nums text-(--d-ink)">{naira(p.amount)}</p>
                  <p className="text-sm text-(--d-ink)">{PURPOSE[p.purpose] ?? p.purpose}: {p.description}</p>
                  <p className="truncate text-xs text-(--d-muted)">{p.businessName} · {p.ownerName} {p.ownerEmail ? `· ${p.ownerEmail}` : ''}</p>
                </div>
                <div className="text-right text-xs text-(--d-muted)">
                  {p.submittedAt && <p>{format(new Date(p.submittedAt), 'd MMM, HH:mm')}</p>}
                  <p className="font-mono">{p.reference}</p>
                  {p.status === 'REJECTED' && <p className="text-red-700">Rejected</p>}
                  {p.status === 'CONFIRMED' && <p className="text-emerald-700">Confirmed</p>}
                </div>
              </div>
              {p.receiptUrl && (
                <a href={p.receiptUrl} target="_blank" rel="noopener noreferrer" className="block border-b border-(--d-line) bg-(--d-surface-2)">
                  {/\.pdf($|\?)/i.test(p.receiptUrl) ? (
                    <span className="flex h-28 items-center justify-center gap-2 text-xs text-(--d-muted)"><FileText className="h-5 w-5" /> Open receipt (PDF)</span>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.receiptUrl} alt="Transfer receipt" className="h-40 w-full object-contain" />
                  )}
                </a>
              )}
              {p.rejectionReason && <p className="px-5 py-3 text-sm text-red-700">{p.rejectionReason}</p>}
              {p.status === 'AWAITING_CONFIRMATION' && (
                <div className="flex gap-2 px-5 py-3">
                  <Button className="flex-1" disabled={confirm.isPending} onClick={() => confirm.mutate(p.reference)}>
                    <CheckCircle2 className="mr-1.5 h-4 w-4" /> Money received
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => setRejecting(p)}>
                    <XCircle className="mr-1.5 h-4 w-4" /> Not received
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject this payment?</DialogTitle></DialogHeader>
          <p className="text-sm text-(--d-muted)">The seller is emailed this reason and the purchase is cancelled.</p>
          <Textarea rows={3} maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="We can't find this transfer in our account." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={reject.isPending} onClick={() => rejecting && reject.mutate({ ref: rejecting.reference, why: reason })}>Reject</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
