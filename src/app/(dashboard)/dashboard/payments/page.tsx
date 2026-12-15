'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/ui/page-header';
import EmptyState from '@/components/ui/empty-state';
import StatusBadge from '@/components/ui/status-badge';
import PaginationControls from '@/components/ui/pagination-controls';
import { CreditCard, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { getApiError } from '@/lib/utils';
import RefundRepaymentsCard from '@/components/features/refunds/refund-repayments-card';

export default function DashboardPaymentsPage() {
  const [page, setPage] = useState(0);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['business-payments', page],
    queryFn: () => businessesApi.getPayments(page, 15),
  });

  const { data: summary } = useQuery({
    queryKey: ['business-payments-summary'],
    queryFn: () => businessesApi.getPaymentsSummary(),
  });

  const resyncMutation = useMutation({
    mutationFn: (reference: string) => businessesApi.resyncPayment(reference),
    onSuccess: () => {
      toast.success('Payment confirmed with the gateway — order updated.');
      queryClient.invalidateQueries({ queryKey: ['business-payments'] });
      queryClient.invalidateQueries({ queryKey: ['business-payments-summary'] });
    },
    onError: (error) => toast.error(getApiError(error, 'The gateway has not confirmed this payment yet.')),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        subtitle={
          summary
            ? `${summary.paid} paid${summary.pending > 0 ? ` · ${summary.pending} pending/abandoned attempt${summary.pending === 1 ? '' : 's'}` : ''}`
            : `${data?.totalElements ?? 0} total transactions`
        }
      />

      <RefundRepaymentsCard />

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
        </div>
      ) : !data?.content?.length ? (
        <div className="rounded-2xl border border-(--d-line) bg-(--d-surface)">
          <EmptyState icon={CreditCard} title="No payments yet" subtitle="Payments show here once customers check out." />
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
          {data.content.map((payment) => (
            <li key={payment.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-(--d-ink)">
                  {payment.orderId ? (
                    <Link href={`/dashboard/orders/${payment.orderId}`} className="hover:underline">Order #{payment.orderId}</Link>
                  ) : (
                    <span className="text-(--d-muted)">No order</span>
                  )}
                  <span className="font-normal text-(--d-faint)"> · {payment.paymentGateway === 'transfer' ? 'Bank transfer' : 'Online'}</span>
                </p>
                <p className="truncate text-xs text-(--d-faint)">
                  {payment.createdAt ? format(new Date(payment.createdAt.replace(' ', 'T')), 'd MMM yyyy, HH:mm') : '—'}
                  {' · '}<span className="font-mono">{payment.reference}</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-(--d-ink)" title="Amount the customer paid">
                  {payment.currency === 'NGN' ? '₦' : `${payment.currency} `}{payment.amount.toLocaleString()}
                </p>
                {payment.status === 'paid' && payment.sellerShare != null && payment.sellerShare !== payment.amount && (
                  <p className="text-xs text-(--d-muted)">You get ₦{payment.sellerShare.toLocaleString()}</p>
                )}
              </div>
              <div className="flex w-28 shrink-0 items-center justify-end gap-1">
                <StatusBadge status={payment.status} type="payment" />
                {/* Only an online payment can be re-checked with the gateway; transfers are confirmed on the Transfers page. */}
                {payment.paymentGateway !== 'transfer' && (payment.status === 'pending' || payment.status === 'failed') && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Check again with the payment provider"
                    aria-label="Check again with the payment provider"
                    disabled={resyncMutation.isPending}
                    onClick={() => resyncMutation.mutate(payment.reference)}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${resyncMutation.isPending && resyncMutation.variables === payment.reference ? 'animate-spin' : ''}`} />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <PaginationControls
        page={page}
        totalPages={data?.totalPages ?? 0}
        isFirst={data?.first ?? true}
        isLast={data?.last ?? true}
        onPrev={() => setPage((p) => p - 1)}
        onNext={() => setPage((p) => p + 1)}
      />
    </div>
  );
}
