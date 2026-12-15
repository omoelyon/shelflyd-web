'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { refundRepaymentsApi, type RefundDebt } from '@/lib/api/refund-repayments';
import { DebtList } from '@/components/features/refunds/refund-repayments-card';
import { getApiError } from '@/lib/utils';
import { FileText } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import StatusBadge from '@/components/ui/status-badge';
import { businessesApi } from '@/lib/api/businesses';
import { formatNaira } from '@/components/features/inventory/format';
import { cn } from '@/lib/utils';
import { Pager } from './products-tab';

const when = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

const PURPOSE: Record<string, string> = { SHOP_BUILD: 'Build with AI', AI_CREDIT: 'AI credit', DOMAIN: 'Domain', REFUND_REPAYMENT: 'Refund repayment' };
const PLATFORM_STATUS: Record<string, { label: string; tone: string }> = {
  AWAITING_RECEIPT: { label: 'No receipt yet', tone: 'bg-(--d-muted-bg) text-(--d-ink-3)' },
  AWAITING_CONFIRMATION: { label: 'To confirm', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  CONFIRMED: { label: 'Money received', tone: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  REJECTED: { label: 'Not received', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
};

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold text-(--d-ink)">{title}</h2>
        {hint && <p className="text-sm text-(--d-muted)">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="rounded-2xl bg-(--d-surface) px-5 py-6 text-sm text-(--d-muted) shadow-card-md">{children}</p>
);

function Receipt({ url }: { url: string | null }) {
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-(--d-accent) hover:underline">
      <FileText className="h-3.5 w-3.5" aria-hidden="true" /> Receipt
    </a>
  );
}

/** How money moves for one store: transfers waiting for the seller, every shopper payment, and what it paid Shelflyd. */
export default function PaymentsTab({ businessId }: { businessId: number }) {
  const [page, setPage] = useState(0);
  const transfers = useQuery({ queryKey: ['admin-store-transfers', businessId], queryFn: () => businessesApi.adminTransfers(businessId, 'awaiting') });
  const payments = useQuery({ queryKey: ['admin-store-payments', businessId, page], queryFn: () => businessesApi.adminPayments(businessId, page) });
  const platform = useQuery({ queryKey: ['admin-store-platform', businessId], queryFn: () => businessesApi.adminPlatformPayments(businessId) });

  return (
    <div className="space-y-8">
      <RefundDebts businessId={businessId} />

      <Section title="Transfers waiting for the seller" hint="Shoppers who paid the store’s account and sent a receipt. The seller confirms these, not Shelflyd.">
        {transfers.isLoading ? <Skeleton className="h-20 rounded-2xl" /> : !transfers.data?.length ? (
          <Empty>Nothing waiting.</Empty>
        ) : (
          <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
            {transfers.data.map((t) => (
              <li key={t.reference} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                <span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(t.amount)}</span>
                <span className="min-w-0 flex-1 truncate text-(--d-ink-2)">{t.buyerName || t.buyerEmail || 'Shopper'} · {t.items.join(', ')}</span>
                <span className="text-xs text-(--d-muted)">Sent {when(t.submittedAt)}</span>
                <Receipt url={t.receiptUrl} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Payments from shoppers" hint="Every payment attempt, newest first, including ones that weren’t finished.">
        {payments.isLoading ? <Skeleton className="h-48 rounded-2xl" /> : !payments.data?.content.length ? (
          <Empty>No payments yet.</Empty>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl bg-(--d-surface) shadow-card-md">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-(--d-line) text-left text-xs font-semibold uppercase tracking-wide text-(--d-muted)">
                    <th scope="col" className="px-5 py-2.5">When</th>
                    <th scope="col" className="px-3 py-2.5">How</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Paid</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Store gets</th>
                    <th scope="col" className="px-3 py-2.5">Order</th>
                    <th scope="col" className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--d-line)">
                  {payments.data.content.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-2.5 text-(--d-ink-2)">{when(p.createdAt)}<span className="block font-mono text-[11px] text-(--d-faint)">{p.reference}</span></td>
                      <td className="px-3 py-2.5 text-(--d-ink-2)">{p.paymentGateway === 'transfer' ? 'Bank transfer' : 'Online'}</td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-(--d-ink)">{formatNaira(p.amount)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-(--d-ink-2)">{formatNaira(p.sellerShare ?? p.amount)}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-(--d-muted)">{p.orderId ? `#${p.orderId}` : '—'}</td>
                      <td className="px-5 py-2.5">
                        <StatusBadge status={p.status} type="payment" />
                        {p.refundStatus && <span className="ml-1.5 text-xs text-red-700 dark:text-red-300">Refund {p.refundStatus.toLowerCase()}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} totalPages={payments.data.totalPages} onPage={setPage} />
          </>
        )}
      </Section>

      <Section title="Paid to Shelflyd" hint="Build with AI, domains and AI credit paid by bank transfer.">
        {platform.isLoading ? <Skeleton className="h-20 rounded-2xl" /> : !platform.data?.length ? (
          <Empty>Nothing paid to Shelflyd by transfer.</Empty>
        ) : (
          <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
            {platform.data.map((r) => {
              const status = PLATFORM_STATUS[r.status] ?? { label: r.status, tone: 'bg-(--d-muted-bg) text-(--d-ink-3)' };
              return (
                <li key={r.reference} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm">
                  <span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(r.amount)}</span>
                  <span className="min-w-0 flex-1 truncate text-(--d-ink-2)">{PURPOSE[r.purpose] ?? r.purpose}{r.description ? ` · ${r.description}` : ''}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', status.tone)}>{status.label}</span>
                  <span className="text-xs text-(--d-muted)">{when(r.decidedAt ?? r.submittedAt)}</span>
                  <Receipt url={r.receiptUrl} />
                  {r.rejectionReason && <span className="w-full text-xs text-red-700 dark:text-red-300">{r.rejectionReason}</span>}
                </li>
              );
            })}
          </ul>
        )}
        {platform.data?.some((r) => r.status === 'AWAITING_CONFIRMATION') && (
          <Link href="/admin/platform-payments" className="inline-block text-sm font-medium text-(--d-accent) hover:underline">Confirm it on Platform payments</Link>
        )}
      </Section>
    </div>
  );
}

/**
 * Refunds this store owes Shelflyd back: Paystack refunds card payments from Shelflyd's balance after the store's share
 * was paid out, and the store repays its part from its next card sales (or by transfer once overdue).
 */
function RefundDebts({ businessId }: { businessId: number }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-store-debts', businessId], queryFn: () => refundRepaymentsApi.adminForStore(businessId) });
  const [waiving, setWaiving] = useState<RefundDebt | null>(null);
  const [note, setNote] = useState('');
  const waive = useMutation({
    mutationFn: () => refundRepaymentsApi.adminWaive(businessId, waiving!.id, note.trim()),
    onSuccess: () => {
      toast.success('Written off.');
      setWaiving(null);
      setNote('');
      void qc.invalidateQueries({ queryKey: ['admin-store-debts', businessId] });
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t write this off.')),
  });

  if (isLoading || !data || data.debts.length === 0) return null;
  return (
    <Section title="Owed to Shelflyd from refunds"
      hint="Card refunds Shelflyd paid after the store’s share was paid out. Repaid from its next card sales; overdue amounts are asked for by transfer and the store is paused until paid.">
      <div className="flex flex-wrap gap-4 text-sm">
        <span className="text-(--d-ink)">Still owed: <strong className="tabular-nums">{formatNaira(data.owed)}</strong></span>
        {data.overdue > 0 && <span className="font-medium text-red-700 dark:text-red-300">Overdue: {formatNaira(data.overdue)} (store paused)</span>}
        {data.payReference && <span className="text-(--d-muted)">Transfer request {data.payReference}{data.payStatus === 'AWAITING_CONFIRMATION' ? ': receipt to check on Platform payments' : ''}</span>}
      </div>
      <DebtList summary={data} action={(d) => d.status === 'OPEN' && (
        <Button type="button" size="sm" variant="outline" onClick={() => { setWaiving(d); setNote(''); }}>Write off</Button>
      )} />
      {data.recoveries.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-(--d-accent)">Repayment history ({data.recoveries.length})</summary>
          <ul className="mt-2 space-y-1 text-(--d-ink-2)">
            {data.recoveries.map((r, i) => (
              <li key={`${r.reference}-${r.debtId}-${i}`}>
                {formatNaira(r.amount)} · {r.source === 'SALE' ? 'from a card sale' : 'by transfer'} · <span className="font-mono text-xs">{r.reference}</span> · {when(r.at)}
              </li>
            ))}
          </ul>
        </details>
      )}

      <Dialog open={!!waiving} onOpenChange={(o) => { if (!o) setWaiving(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Write off {waiving ? formatNaira(waiving.remaining) : ''}?</DialogTitle>
            <DialogDescription>The store won’t have to repay what’s left of this refund; Shelflyd bears it. This can’t be undone.</DialogDescription>
          </DialogHeader>
          <label htmlFor="waive-note" className="text-sm font-medium text-(--d-ink)">Why</label>
          <Textarea id="waive-note" rows={3} maxLength={250} value={note} onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Shelflyd's mistake; goodwill after a courier problem" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setWaiving(null)}>Cancel</Button>
            <Button type="button" disabled={!note.trim() || waive.isPending} onClick={() => waive.mutate()}>
              {waive.isPending ? 'Writing off…' : 'Write off'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Section>
  );
}
