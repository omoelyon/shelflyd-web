'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus, Scissors } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Chip, primaryBtn } from '@/components/features/custom-orders/ui';
import { customOrdersApi, shortDay, stylesApi } from '@/lib/api/custom-orders';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';

/** Styles customers can order made to measure from the store's page, and how full the coming weeks are. */
export default function StylesPage() {
  const { data: styles, isLoading } = useQuery({ queryKey: ['custom-styles'], queryFn: stylesApi.mine });
  const { data: weeks } = useQuery({ queryKey: ['custom-capacity'], queryFn: stylesApi.capacity });
  const { data: settings } = useQuery({ queryKey: ['custom-order-settings'], queryFn: customOrdersApi.settings });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-(--d-muted)">Customers order these from your store, give their measurements and pay the deposit by transfer. Each order lands on your job board.</p>
        <Link href="/dashboard/custom-orders/styles/new" className={primaryBtn}><Plus className="h-4 w-4" aria-hidden="true" /> Add style</Link>
      </div>

      <section className="space-y-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold">Coming weeks</h2>
          <Link href="/dashboard/custom-orders/settings" className="text-sm font-semibold text-(--d-accent)">
            {settings?.weeklyCapacity ? `${settings.weeklyCapacity} a week` : 'No weekly limit'}{settings?.rushPercent ? ` · rush +${settings.rushPercent}%` : ' · no rush orders'} · change
          </Link>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {(weeks ?? []).map((w) => {
            const full = w.capacity != null && w.booked >= w.capacity;
            const pct = w.capacity ? Math.min(100, Math.round((w.booked / w.capacity) * 100)) : 0;
            return (
              <div key={w.weekStart} className={cn('rounded-xl p-2.5 text-center', full ? 'bg-rose-50 dark:bg-rose-500/15' : 'bg-(--d-surface-2)')}>
                <p className="text-[11px] text-(--d-muted)">{shortDay(w.weekStart).replace(/^\w+ /, '')}</p>
                <p className={cn('font-display text-lg font-bold tabular-nums', full && 'text-rose-700 dark:text-rose-300')}>{w.booked}{w.capacity != null && <span className="text-xs font-medium text-(--d-muted)">/{w.capacity}</span>}</p>
                {w.capacity != null && <div className="mt-1 h-1 overflow-hidden rounded-full bg-(--d-line)"><div className={cn('h-full', full ? 'bg-rose-500' : 'bg-(--d-accent)')} style={{ width: `${pct}%` }} /></div>}
              </div>
            );
          })}
        </div>
        <p className="text-xs text-(--d-muted)">Outfits due each week (week starting Monday), from all your custom orders. A full week pushes new orders to the next one.</p>
      </section>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /></div>
      ) : !styles?.length ? (
        <div className="rounded-2xl bg-(--d-surface) p-8 text-center shadow-card-md">
          <Scissors className="mx-auto h-8 w-8 text-(--d-accent)" aria-hidden="true" />
          <p className="mt-3 font-semibold">No styles yet</p>
          <p className="mt-1 text-sm text-(--d-muted)">Add the outfits you sew most, with a photo and a price, so customers can order them to their size.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {styles.map((s) => (
            <li key={s.id}>
              <Link href={`/dashboard/custom-orders/styles/${s.id}`} className="flex gap-3 rounded-2xl bg-(--d-surface) p-3 shadow-card-md transition-shadow hover:shadow-lg focus-visible:ring-2 focus-visible:ring-(--d-accent)">
                <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-(--d-surface-2)">
                  {s.photos[0] && <Image src={s.photos[0]} alt="" fill sizes="80px" className="object-cover" unoptimized={!canOptimizeImage(s.photos[0])} />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate font-semibold">{s.name}</p>
                  <p className="text-sm text-(--d-muted)">From {formatMoney(s.fromPrice)} · {s.workDays} days</p>
                  <p className="text-sm">Ready from <strong>{shortDay(s.earliest)}</strong></p>
                  {!s.listed && <Chip>Hidden from store</Chip>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
