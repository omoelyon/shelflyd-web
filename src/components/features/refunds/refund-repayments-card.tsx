'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { refundRepaymentsApi, type RefundDebt, type RefundRepaymentSummary } from '@/lib/api/refund-repayments';
import { formatNaira } from '@/components/features/inventory/format';
import { cn } from '@/lib/utils';

const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const DEBT_STATUS: Record<RefundDebt['status'], { label: string; tone: string }> = {
  OPEN: { label: 'Being repaid', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  RECOVERED: { label: 'Repaid', tone: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  WAIVED: { label: 'Written off', tone: 'bg-(--d-muted-bg) text-(--d-ink-3)' },
};

/** One line per refund a store owes back, with how much is left. Shared by the seller and the admin. */
export function DebtList({ summary, action }: { summary: RefundRepaymentSummary; action?: (d: RefundDebt) => React.ReactNode }) {
  return (
    <ul className="divide-y divide-(--d-line) overflow-hidden rounded-xl border border-(--d-line)">
      {summary.debts.map((d) => {
        const status = DEBT_STATUS[d.status];
        const overdue = d.status === 'OPEN' && new Date(d.dueAt) < new Date();
        return (
          <li key={d.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-(--d-ink)">{d.reason ?? 'Refund'}</span>
              <span className="block text-xs text-(--d-muted)">
                {formatNaira(d.amount)} · repaid {formatNaira(d.recovered)}
                {d.status === 'OPEN' && <> · {overdue ? <span className="font-medium text-red-700 dark:text-red-300">overdue since {date(d.dueAt)}</span> : `due by ${date(d.dueAt)}`}</>}
                {d.waiveNote && <> · {d.waiveNote}</>}
              </span>
            </span>
            {d.status === 'OPEN' && <span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(d.remaining)} left</span>}
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', status.tone)}>{status.label}</span>
            {action?.(d)}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The seller's refund repayments: shown on Payments only when the store has ever owed one. Explains that the amount
 * comes out of the next card sales, and links to pay by transfer once it's overdue.
 */
export default function RefundRepaymentsCard() {
  const { data } = useQuery({ queryKey: ['refund-repayments'], queryFn: refundRepaymentsApi.mine, retry: false });
  if (!data || data.debts.length === 0) return null;
  return (
    <section id="repayments" aria-labelledby="repayments-title" className="space-y-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="repayments-title" className="text-base font-semibold text-(--d-ink)">Refund repayments</h2>
          <p className="mt-0.5 max-w-[60ch] text-sm text-(--d-muted)">
            When a card order is refunded after your share was paid out, Shelflyd refunds the customer and you repay your part.
            It comes out of your next card sales automatically.
          </p>
        </div>
        {data.overdue > 0 && data.payReference && (
          <Link href={`/dashboard/pay/${data.payReference}`} className="inline-flex h-9 items-center rounded-lg bg-(--d-strong) px-4 text-sm font-semibold text-white hover:opacity-90">
            Pay {formatNaira(data.overdue)} now
          </Link>
        )}
      </div>
      {data.overdue > 0 && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-500/10 dark:text-red-300">
          {formatNaira(data.overdue)} is overdue. Your store takes no new orders until it’s paid by transfer{data.payStatus === 'AWAITING_CONFIRMATION' ? '. We’re checking your receipt.' : '.'}
        </p>
      )}
      <DebtList summary={data} />
    </section>
  );
}
