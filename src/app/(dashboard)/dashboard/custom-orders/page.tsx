'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Ruler } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { customOrdersApi, shortDay, type CustomOrder } from '@/lib/api/custom-orders';
import { formatMoney } from '@/lib/money';
import { Chip, orderChips, primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import { cn } from '@/lib/utils';

const todayYmd = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos' }).format(new Date());
const inDays = (n: number) => {
  const d = new Date(`${todayYmd()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The job board: every open order in a column for the stage it's at, with what each one is waiting on. */
export default function CustomOrdersBoard() {
  const { data: orders, isLoading } = useQuery({ queryKey: ['custom-orders'], queryFn: customOrdersApi.board });
  const { data: settings } = useQuery({ queryKey: ['custom-order-settings'], queryFn: customOrdersApi.settings });

  const { columns, cancelled, stats } = useMemo(() => {
    const list = orders ?? [];
    const stageNames = settings?.stages ?? [];
    const cols = stageNames.map((name) => ({ name, jobs: [] as CustomOrder[] }));
    const extra = new Map<string, CustomOrder[]>();
    const off: CustomOrder[] = [];
    for (const o of list) {
      if (o.status === 'CANCELLED') { off.push(o); continue; }
      const name = o.stages[o.stageIndex]?.name ?? '';
      const col = cols.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (col) col.jobs.push(o);
      else extra.set(name, [...(extra.get(name) ?? []), o]);
    }
    for (const [name, jobs] of extra) cols.push({ name, jobs });
    const open = list.filter((o) => o.status === 'SENT' || o.status === 'ACTIVE');
    const week = inDays(7);
    return {
      columns: cols,
      cancelled: off,
      stats: {
        dueThisWeek: open.filter((o) => o.readyBy && o.readyBy <= week && !o.late).length,
        late: open.filter((o) => o.late).length,
        depositWaiting: open.filter((o) => !o.depositPaidAt && Number(o.deposit) > 0).length,
        toCollect: open.reduce((sum, o) => sum + Number(o.balance), 0),
      },
    };
  }, [orders, settings]);

  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Link href="/dashboard/custom-orders/measurements/take" className={secondaryBtn}><Ruler className="h-4 w-4" aria-hidden="true" /> Take measurements</Link>
        <Link href="/dashboard/custom-orders/new" className={primaryBtn}><Plus className="h-4 w-4" aria-hidden="true" /> New order</Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Due this week" value={String(stats.dueThisWeek)} />
        <Stat label="Late" value={String(stats.late)} alert={stats.late > 0} />
        <Stat label="Waiting for deposit" value={String(stats.depositWaiting)} />
        <Stat label="Still to collect" value={formatMoney(stats.toCollect)} />
      </div>

      {(orders ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center text-sm text-(--d-muted)">
          No orders yet. Start with <strong className="text-(--d-ink)">Take measurements</strong> when a customer comes in, then make their order.
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          <div className="grid auto-cols-[minmax(230px,1fr)] grid-flow-col gap-3">
            {columns.map((col) => (
              <div key={col.name} className="flex min-h-[320px] flex-col gap-2.5 rounded-2xl bg-(--d-muted-bg) p-3">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-sm font-bold text-(--d-ink-2)">{col.name}</h2>
                  <span className="text-xs font-semibold text-(--d-muted)">{col.jobs.length}</span>
                </div>
                {col.jobs.map((o) => <JobCard key={o.id} order={o} />)}
              </div>
            ))}
          </div>
        </div>
      )}

      {cancelled.length > 0 && (
        <details className="rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
          <summary className="cursor-pointer text-sm font-semibold text-(--d-ink-2)">Cancelled in the last 30 days ({cancelled.length})</summary>
          <ul className="mt-3 space-y-2">
            {cancelled.map((o) => (
              <li key={o.id}><Link href={`/dashboard/custom-orders/${o.id}`} className="text-sm hover:underline">{o.customerName} · {o.title} ({o.code})</Link></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Stat({ label, value, alert }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={cn('rounded-2xl bg-(--d-surface) p-4 shadow-card-md', alert && 'ring-2 ring-rose-200 dark:ring-rose-500/40')}>
      <p className={cn('text-xs', alert ? 'text-rose-700 dark:text-rose-300' : 'text-(--d-muted)')}>{label}</p>
      <p className={cn('mt-1 font-display text-2xl font-bold tabular-nums', alert && 'text-rose-700 dark:text-rose-300')}>{value}</p>
    </div>
  );
}

function JobCard({ order: o }: { order: CustomOrder }) {
  return (
    <Link href={`/dashboard/custom-orders/${o.id}`}
      className={cn('flex flex-col gap-2 rounded-xl bg-(--d-surface) p-3 shadow-sm transition-shadow hover:shadow-card-md focus-visible:ring-2 focus-visible:ring-(--d-accent)',
        o.late && 'ring-2 ring-rose-200 dark:ring-rose-500/40')}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-(--d-ink)">{o.customerName}</p>
        {o.readyBy && <span className="shrink-0 text-xs text-(--d-muted)">{shortDay(o.readyBy)}</span>}
      </div>
      <p className="text-[13px] leading-snug text-(--d-ink-3)">{o.title}</p>
      <div className="flex flex-wrap gap-1.5">
        {o.groupId && <Chip tone="group">Aso-ebi</Chip>}
        {orderChips(o).map((c) => <Chip key={c.label} tone={c.tone}>{c.label}</Chip>)}
      </div>
    </Link>
  );
}
