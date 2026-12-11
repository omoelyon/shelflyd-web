'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ImageOff, ShoppingBag } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import StatusBadge from '@/components/ui/status-badge';
import { businessesApi } from '@/lib/api/businesses';
import { formatNaira } from '@/components/features/inventory/format';
import { cn } from '@/lib/utils';
import { Pager } from './products-tab';
import type { Order } from '@/types';

const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'To prepare or on the way' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
] as const;

const when = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';

function how(o: Order): string {
  if (o.eventDay) return `Collect at ${o.eventName ?? 'the event'}`;
  if (o.orderType === 'PICKUP') return o.pickupLocationName ? `Pickup · ${o.pickupLocationName}` : 'Pickup';
  return 'Delivery';
}

/** One store's orders, filterable, with each order's details (buyer, delivery, items) in a dialog. */
export default function OrdersTab({ businessId }: { businessId: number }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('ALL');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-store-orders', businessId, filter, page],
    queryFn: () => businessesApi.adminOrders(businessId, page, filter),
  });

  return (
    <section aria-label="Orders" className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Show orders">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => { setFilter(f.value); setPage(0); }}
            className={cn('rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
              filter === f.value ? 'bg-(--d-strong) text-white' : 'bg-(--d-muted-bg) text-(--d-ink-2) hover:bg-(--d-line-strong)')}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : isError ? (
        <p className="rounded-2xl bg-(--d-surface) py-10 text-center text-sm text-(--d-muted) shadow-card-md">We couldn’t load the orders. Try again.</p>
      ) : !data?.content.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) py-12 text-center text-sm text-(--d-muted) shadow-card-md">
          <ShoppingBag className="h-8 w-8" aria-hidden="true" /> {filter === 'ALL' ? 'No orders yet.' : 'No orders here.'}
        </div>
      ) : (
        <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
          {data.content.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => setOpen(o.id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-(--d-surface-2)">
                <span className="w-14 shrink-0 font-mono text-xs text-(--d-faint)">#{o.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-(--d-ink)">{o.buyerName || 'Customer'}</span>
                  <span className="block truncate text-xs text-(--d-muted)">
                    {o.itemCount ? `${o.itemCount} item${o.itemCount === 1 ? '' : 's'} · ` : ''}{how(o)} · {when(o.createdAt)}
                  </span>
                </span>
                {o.itemsTotal != null && <span className="hidden text-sm font-semibold tabular-nums text-(--d-ink) sm:inline">{formatNaira(o.itemsTotal)}</span>}
                <StatusBadge status={o.status} type="order" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}

      <Dialog open={open != null} onOpenChange={(o) => { if (!o) setOpen(null); }}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">Order #{open}</DialogTitle>
          </DialogHeader>
          {open != null && <OrderDetail businessId={businessId} orderId={open} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

function OrderDetail({ businessId, orderId }: { businessId: number; orderId: number }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-store-order', businessId, orderId],
    queryFn: () => businessesApi.adminOrder(businessId, orderId),
  });
  if (isLoading) return <Skeleton className="h-64 rounded-xl" />;
  if (isError || !data) return <p className="text-sm text-(--d-muted)">We couldn’t load this order.</p>;
  const { order: o, items } = data;
  const itemsTotal = items.reduce((sum, i) => sum + (i.totalPrice ?? 0), 0);
  const address = [o.deliveryAddressLine, o.deliveryCity, o.deliveryState].filter(Boolean).join(', ');

  return (
    <div className="space-y-5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={o.status} type="order" />
        {o.status === 'PROCESSING' && o.readyForPickupAt && <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800 dark:bg-sky-500/15 dark:text-sky-300">Ready for pickup</span>}
        <span className="text-(--d-muted)">Placed {when(o.createdAt)}</span>
      </div>

      {o.stockShortfall && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">Stock ran short: {o.stockShortfall}</p>
      )}
      {o.status === 'CANCELLED' && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-red-800 dark:bg-red-500/10 dark:text-red-300">
          Cancelled {when(o.cancelledAt)}{o.cancelReason ? `: ${o.cancelReason}` : ''}
        </p>
      )}

      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-(--d-muted)">Customer</dt>
          <dd className="text-(--d-ink)">{o.buyerName || o.deliveryContactName || 'Customer'}</dd>
          {o.deliveryContactPhone && <dd><a href={`tel:${o.deliveryContactPhone}`} className="text-(--d-accent) hover:underline">{o.deliveryContactPhone}</a></dd>}
        </div>
        <div>
          <dt className="text-xs text-(--d-muted)">{o.orderType === 'PICKUP' ? 'Collection' : 'Delivery'}</dt>
          <dd className="text-(--d-ink)">
            {o.eventDay ? `${o.eventName ?? 'Event'}, ${new Date(o.eventDay).toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short' })}`
              : o.orderType === 'PICKUP' ? (o.pickupLocationName ? `${o.pickupLocationName}${o.pickupLocationAddress ? `, ${o.pickupLocationAddress}` : ''}` : 'Store pickup address')
              : address || 'No address'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-(--d-muted)">Paid by</dt>
          <dd className="text-(--d-ink)">{o.paymentMethod === 'transfer' ? 'Bank transfer to the store' : o.paymentMethod ? 'Card / online' : '—'}</dd>
        </div>
        {o.eventName && !o.eventDay && (
          <div>
            <dt className="text-xs text-(--d-muted)">Event</dt>
            <dd className="text-(--d-ink)">{o.eventName}</dd>
          </div>
        )}
      </dl>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-(--d-muted)">Items</p>
        <ul className="mt-2 divide-y divide-(--d-line) rounded-xl border border-(--d-line)">
          {items.map((i, n) => (
            <li key={`${i.productId}-${n}`} className="flex items-center gap-3 px-3 py-2.5">
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-(--d-surface-2)">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image ? <img src={i.image} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-(--d-faint)"><ImageOff className="h-4 w-4" /></span>}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-(--d-ink)">{i.name}</span>
                <span className="block text-xs text-(--d-muted)">
                  {i.quantity} {i.unit} × {formatNaira(i.unitPrice)}{i.groupName ? ` · ${i.groupName}` : ''}
                </span>
                {i.note && <span className="block text-xs italic text-(--d-muted)">“{i.note}”</span>}
              </span>
              <span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(i.totalPrice)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 flex justify-between px-1 font-semibold text-(--d-ink)">
          <span>Items total</span><span className="tabular-nums">{formatNaira(itemsTotal)}</span>
        </p>
      </div>
    </div>
  );
}
