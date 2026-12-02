'use client';

import Link from 'next/link';
import type { BusinessStats } from '@/types';

/** A compact row of the order statuses that actually have orders — no grid of zeros. */
export default function OrdersAtAGlance({ stats }: { stats: BusinessStats }) {
  if (stats.totalOrders === 0) return null;

  const items = [
    // Ready pickup orders are PROCESSING on the server; show them apart so the two chips don't double count.
    { label: 'Processing', value: Math.max(0, stats.processingOrders - stats.readyForPickupOrders) },
    { label: 'Ready for pickup', value: stats.readyForPickupOrders },
    { label: 'Dispatched', value: stats.dispatchedOrders },
    { label: 'Completed', value: stats.completedOrders },
  ].filter((i) => i.value > 0);

  return (
    <section aria-labelledby="glance-heading" className="bg-(--d-surface) rounded-2xl shadow-card-md p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="glance-heading" className="font-bold text-sm text-(--d-ink) font-heading">
          Orders at a glance
        </h2>
        <p className="text-xs text-(--d-muted)">
          {stats.totalOrders} {stats.totalOrders === 1 ? 'order' : 'orders'} in total
        </p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href="/dashboard/orders"
              className="inline-flex items-center gap-2 rounded-full bg-(--d-muted-bg) hover:bg-(--d-line-strong) transition-colors px-3 py-1.5 text-xs text-(--d-ink-2) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--d-accent)"
            >
              <span className="font-bold text-(--d-ink) tabular-nums">{item.value}</span>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
