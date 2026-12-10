'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { CheckCircle2, FileText, Landmark, XCircle } from 'lucide-react';
import { transfersApi, type TransferForSeller } from '@/lib/api/transfers';
import PageHeader from '@/components/ui/page-header';
import EmptyState from '@/components/ui/empty-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getApiError, cn } from '@/lib/utils';

const naira = (n: number | null | undefined) => (n == null ? '—' : `₦${Number(n).toLocaleString()}`);

/** Bank transfers shoppers say they've made: check the bank, then confirm (creates the order) or reject. */
export default function TransfersPage() {
  const [show, setShow] = useState<'awaiting' | 'decided'>('awaiting');
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['transfers', show], queryFn: () => transfersApi.list(show) });
  const [rejecting, setRejecting] = useState<TransferForSeller | null>(null);
  const [reason, setReason] = useState('');

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['transfers'] });
    qc.invalidateQueries({ queryKey: ['transfers-count'] });
    qc.invalidateQueries({ queryKey: ['business-orders'] });
  };

  const confirm = useMutation({
    mutationFn: (ref: string) => transfersApi.confirm(ref),
    onSuccess: (r) => {
      toast.success(r.orderId ? `Confirmed. Order #${r.orderId} created.` : 'Confirmed.');
      refresh();
    },
    onError: (e) => toast.error(getApiError(e, 'Could not confirm this transfer.')),
  });
  const reject = useMutation({
    mutationFn: ({ ref, why }: { ref: string; why: string }) => transfersApi.reject(ref, why),
    onSuccess: () => {
      toast.success('Rejected. The shopper has been told why.');
      setRejecting(null);
      setReason('');
      refresh();
    },
    onError: (e) => toast.error(getApiError(e, 'Could not reject this transfer.')),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Bank transfers" subtitle="Shoppers who paid your account directly. Check your bank app before confirming." />

      <div className="inline-flex rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist" data-tour="transfer-tabs">
        {(['awaiting', 'decided'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={show === k} onClick={() => setShow(k)}
            className={cn('rounded-lg px-3.5 py-1.5 font-medium', show === k ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
            {k === 'awaiting' ? 'To confirm' : 'Recent'}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : !data?.length ? (
        <EmptyState icon={Landmark} title={show === 'awaiting' ? 'Nothing to confirm' : 'No transfers yet'}
          subtitle={show === 'awaiting' ? 'When a shopper pays by transfer and uploads the receipt, it shows up here.' : 'Confirmed and rejected transfers show here.'} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((t) => (
            <div key={t.reference} className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
              <div className="flex items-start justify-between gap-3 border-b border-(--d-line) px-5 py-4">
                <div className="min-w-0">
                  <p className="text-xl font-bold tabular-nums text-(--d-ink)">{naira(t.amount)}</p>
                  <p className="truncate text-sm text-(--d-muted)">{t.buyerName || t.buyerEmail || 'Shopper'}{t.buyerPhone ? ` · ${t.buyerPhone}` : ''}</p>
                </div>
                <div className="text-right text-xs text-(--d-muted)">
                  {t.submittedAt && <p>{format(new Date(t.submittedAt), 'd MMM, h:mm a')}</p>}
                  <p className="font-mono">{t.reference}</p>
                </div>
              </div>
              <div className="grid gap-4 p-5 sm:grid-cols-[1fr_140px]">
                <div className="space-y-2 text-sm">
                  <ul className="space-y-0.5 text-(--d-ink)">{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
                  <p className="text-(--d-muted)">
                    {t.orderType === 'DELIVERY' ? `Delivery${t.deliveryAddress ? ` to ${t.deliveryAddress}` : ''}` : `Pickup${t.pickupLocationName ? ` at ${t.pickupLocationName}` : ''}`}
                    {t.deliveryFee ? ` · delivery ${naira(t.deliveryFee)}` : ''}
                  </p>
                  {t.status === 'rejected' && <p className="text-red-700">Rejected: {t.rejectionReason}</p>}
                  {t.status === 'paid' && t.orderId && (
                    <Link href={`/dashboard/orders/${t.orderId}`} className="font-medium text-(--d-accent) hover:underline">Order #{t.orderId}</Link>
                  )}
                </div>
                {t.receiptUrl && (
                  <a href={t.receiptUrl} target="_blank" rel="noopener noreferrer" data-tour="transfer-receipt" className="block overflow-hidden rounded-xl border border-(--d-line) bg-(--d-surface-2)">
                    {/\.pdf($|\?)/i.test(t.receiptUrl) ? (
                      <span className="flex h-32 flex-col items-center justify-center gap-1 text-xs text-(--d-muted)"><FileText className="h-6 w-6" /> Open receipt (PDF)</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={t.receiptUrl} alt="Transfer receipt" className="h-32 w-full object-cover" />
                    )}
                  </a>
                )}
              </div>
              {t.status === 'awaiting_confirmation' && (
                <div className="flex gap-2 border-t border-(--d-line) px-5 py-3" data-tour="transfer-actions">
                  <Button className="flex-1" disabled={confirm.isPending} onClick={() => confirm.mutate(t.reference)}>
                    <CheckCircle2 className="mr-1.5 h-4 w-4" /> Money received
                  </Button>
                  <Button variant="outline" className="flex-1" onClick={() => setRejecting(t)}>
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
          <DialogHeader><DialogTitle>Reject this transfer?</DialogTitle></DialogHeader>
          <p className="text-sm text-(--d-muted)">
            The shopper gets this message and their cart back. Tell them what&apos;s wrong, e.g. the amount didn&apos;t arrive or doesn&apos;t match.
          </p>
          <Textarea rows={3} maxLength={250} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="We can't find this transfer in our account." />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={reject.isPending}
              onClick={() => rejecting && reject.mutate({ ref: rejecting.reference, why: reason })}>Reject transfer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
