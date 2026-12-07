'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { eventsApi, type SellerEventOrder } from '@/lib/api/events';
import { dayLabel } from '@/lib/events';
import { formatMoney } from '@/lib/money';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const STATUS: Record<string, { label: string; className: string }> = {
  PROCESSING: { label: 'To prepare', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
  DISPATCHED: { label: 'On its way', className: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  COMPLETED: { label: 'Collected', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  CANCELLED: { label: 'Cancelled', className: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300' },
};

/**
 * The store's orders from the event market. "Collect at the event" orders come first, grouped by the day they're
 * collected, so the seller knows what to bring each day; then the rest (delivered, or collected from the store).
 */
export default function SellerEventOrders({ slug }: { slug: string }) {
  const { data = [], isLoading } = useQuery({ queryKey: ['seller-event-orders', slug], queryFn: () => eventsApi.sellerOrders(slug) });

  const collect = data.filter((o) => o.collectDay);
  const byDay = new Map<string, SellerEventOrder[]>();
  collect.forEach((o) => byDay.set(o.collectDay!, [...(byDay.get(o.collectDay!) ?? []), o]));
  const days = [...byDay.keys()].sort();
  const other = data.filter((o) => !o.collectDay);
  const live = data.filter((o) => o.status !== 'CANCELLED');
  const total = live.reduce((sum, o) => sum + (o.itemsTotal ?? 0), 0);

  return (
    <section aria-labelledby="event-orders" className="space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="event-orders" className="text-base font-semibold text-(--d-ink)">Orders from the event market</h2>
        {live.length > 0 && (
          <p className="text-sm text-(--d-muted) tabular-nums">{live.length} {live.length === 1 ? 'order' : 'orders'} · {formatMoney(total)}</p>
        )}
      </div>
      {isLoading ? (
        <Skeleton className="h-24 rounded-xl" />
      ) : data.length === 0 ? (
        <p className="text-sm text-(--d-muted)">
          No orders from the event market yet. Shoppers who choose &ldquo;At the event&rdquo; at checkout show up here under the day they&apos;ll collect.
        </p>
      ) : (
        <div className="space-y-5">
          {days.map((day) => {
            const list = byDay.get(day)!;
            const open = list.filter((o) => o.status === 'PROCESSING').length;
            return (
              <div key={day} className="space-y-2">
                <h3 className="text-sm font-semibold text-(--d-ink)">
                  Collect on {dayLabel(day)}
                  <span className="ml-2 font-normal text-(--d-muted) tabular-nums">{open} to hand over</span>
                </h3>
                <OrderList orders={list} />
              </div>
            );
          })}
          {other.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-(--d-ink)">Delivery or pickup from your store</h3>
              <OrderList orders={other} />
            </div>
          )}
          <p className="text-xs text-(--d-faint)">
            Open an order to tell the shopper it&apos;s ready, or to check their pickup code when they collect.
          </p>
        </div>
      )}
    </section>
  );
}

function OrderList({ orders }: { orders: SellerEventOrder[] }) {
  return (
    <ul className="divide-y divide-(--d-line) overflow-hidden rounded-xl bg-(--d-muted-bg)">
      {orders.map((o) => {
        const st = o.status ? STATUS[o.status] : null;
        return (
          <li key={o.orderId}>
            <Link href={`/dashboard/orders/${o.orderId}`} className="flex items-center gap-3 px-3.5 py-3 hover:bg-(--d-surface)">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-(--d-ink)">
                  #{o.orderId} · {o.buyerName ?? 'A shopper'}
                </span>
                <span className="block text-xs text-(--d-muted) tabular-nums">
                  {o.itemCount} {o.itemCount === 1 ? 'item' : 'items'}{o.itemsTotal != null ? ` · ${formatMoney(o.itemsTotal)}` : ''}
                  {o.status === 'PROCESSING' && o.collectDay && (o.readyForPickup ? ' · Ready' : '')}
                </span>
              </span>
              {st && <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold', st.className)}>{st.label}</span>}
              <ChevronRight className="h-4 w-4 shrink-0 text-(--d-faint)" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
