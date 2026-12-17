'use client';

import { useMemo, useState } from 'react';
import { Clock, MapPin, Home, Video, ArrowRight } from 'lucide-react';
import { formatDuration, formatWhenShort, LOCATION_LABEL, type BookableService, type LocationMode } from '@/lib/api/bookings';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';
import { useStoreServices } from './use-store-services';

const LOCATION_ICON: Record<LocationMode, typeof MapPin> = { AT_BUSINESS: MapPin, AT_CUSTOMER: Home, ONLINE: Video };

/** "1h 45m – 2h" or "2h". */
function lengthOf(s: BookableService): string {
  if (s.kind === 'CLASS') return formatDuration(s.minDuration);
  return s.minDuration === s.maxDuration ? formatDuration(s.minDuration) : `${formatDuration(s.minDuration)} – ${formatDuration(s.maxDuration)}`;
}

/**
 * The store's services on its home page, above its products: the next opening first (most people's first question
 * is "when can I come?"), then each service with its own next free time and price. Shown only when the store takes
 * bookings and lists at least one service.
 */
export default function ServicesBlock({ hasProducts }: { hasProducts: boolean }) {
  const { slug } = useStorefront();
  const { services, next } = useStoreServices();
  const groups = useMemo(() => Array.from(new Set(services.map((s) => s.group).filter((g): g is string => !!g))), [services]);
  const [group, setGroup] = useState<string | null>(null);
  if (services.length === 0) return null;

  const shown = group ? services.filter((s) => s.group === group) : services;
  const earliest = Object.entries(next)
    .map(([id, at]) => ({ service: services.find((s) => String(s.id) === id), at }))
    .filter((x): x is { service: BookableService; at: string } => !!x.service && x.service.kind === 'APPOINTMENT')
    .sort((a, b) => a.at.localeCompare(b.at))[0];

  return (
    <section id="book" className="mx-auto max-w-6xl px-4 pt-6 sm:pt-10">
      {hasProducts && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:max-w-xl">
          <a href="#book-list" className="rounded-2xl bg-primary p-4 text-primary-foreground transition-opacity hover:opacity-95">
            <span className="block text-base font-bold">Book a service</span>
            <span className="mt-0.5 block text-xs opacity-90">{earliest ? `Next: ${formatWhenShort(earliest.at)}` : 'Choose a time'}</span>
          </a>
          <a href="#shop" className="rounded-2xl bg-(--sf-surface,#f4f4f5) p-4 ring-1 ring-(--sf-line,transparent) transition-colors hover:bg-(--sf-surface-2,#ececec)">
            <span className="block text-base font-bold">Shop products</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">Delivery or pickup</span>
          </a>
        </div>
      )}

      {earliest && (
        <SfLink href={`/storefront/${slug}/book/${earliest.service.id}`}
          className="mb-6 flex items-center gap-3 rounded-2xl bg-[color:var(--sf-accent-soft,#f1f5f9)] p-4 sm:max-w-xl">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted-foreground">Next opening</span>
            <span className="block truncate font-bold">{formatWhenShort(earliest.at)}</span>
          </span>
          <span className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Book now</span>
        </SfLink>
      )}

      <div id="book-list" className="flex items-end justify-between gap-3">
        <h2 className="text-2xl font-bold sm:text-3xl">Book a service</h2>
      </div>
      {groups.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Service groups">
          {[null, ...groups].map((g) => (
            <button key={g ?? 'all'} type="button" onClick={() => setGroup(g)} aria-pressed={group === g}
              className={cn('h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                group === g ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-muted-foreground')}>
              {g ?? 'All'}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-3 divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
        {shown.map((s) => {
          const Icon = LOCATION_ICON[s.locationMode];
          const at = next[String(s.id)];
          return (
            <li key={s.id}>
              <SfLink href={`/storefront/${slug}/book/${s.id}`} className="flex items-start gap-4 p-4 transition-colors hover:bg-muted/40 sm:p-5">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold leading-snug">{s.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{lengthOf(s)}</span>
                    <span className="inline-flex items-center gap-1"><Icon className="h-3.5 w-3.5" aria-hidden="true" />{LOCATION_LABEL[s.locationMode]}</span>
                  </span>
                  <span className="mt-1.5 block text-xs font-semibold text-primary">
                    {at ? `Next: ${formatWhenShort(at)}` : s.kind === 'CLASS' ? 'New dates coming soon' : 'Fully booked for now'}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  {s.fromPrice != null && (
                    <>
                      {s.options.length > 1 && <span className="block text-xs text-muted-foreground">from</span>}
                      <span className="block font-bold tabular-nums">{formatMoney(s.fromPrice)}</span>
                    </>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-semibold">
                    Book <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </span>
              </SfLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
