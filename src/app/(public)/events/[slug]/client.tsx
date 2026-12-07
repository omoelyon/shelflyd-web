'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { CalendarDays, MapPin, Search, Store as StoreIcon, X } from 'lucide-react';
import { eventsApi, type EventStore } from '@/lib/api/events';
import { daysSummary, dayWithHours, joinPath, PHASE_TONE_CLASS, phaseBadge } from '@/lib/events';
import ProductCard from '@/components/features/products/product-card';
import BusinessAvatar from '@/components/layout/business-avatar';
import SafeImage from '@/components/storefront/sections/safe-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { rememberEvent } from '@/lib/event-context';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 24;

/** The attendee market for one event: who's selling, and everything they sell, searchable in one place. */
export default function EventMarket({ slug }: { slug: string }) {
  const { data: event, isError } = useQuery({ queryKey: ['event', slug], queryFn: () => eventsApi.event(slug) });
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [store, setStore] = useState<number | null>(null);

  // Whatever they add to a cart from here counts as a sale at this event.
  useEffect(() => {
    if (event) rememberEvent(event.slug);
  }, [event]);

  // Search as they type, once they pause.
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const products = useInfiniteQuery({
    queryKey: ['event-products', slug, q, category, store] as const,
    queryFn: ({ pageParam }) => eventsApi.products(slug, { page: pageParam, size: PAGE_SIZE, q: q || undefined, category: category || undefined, store: store ?? undefined }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.last ? undefined : last.pageable.pageNumber + 1),
    placeholderData: keepPreviousData,
    enabled: !!event,
  });

  if (isError) {
    return <p className="py-24 text-center text-muted-foreground">We couldn&apos;t load this event just now. Refresh to try again.</p>;
  }
  if (!event) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <Skeleton className="h-56 rounded-3xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    );
  }

  const badge = phaseBadge(event.schedule);
  const items = products.data?.pages.flatMap((p) => p.content) ?? [];
  const total = products.data?.pages[0]?.totalElements ?? 0;
  const selectedStore = event.stores.find((s) => s.id === store) ?? null;
  const filtering = !!(q || category || store);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:py-8">
      {/* The event itself: what, when, where. */}
      <header className="relative overflow-hidden rounded-3xl bg-[#091426] text-white">
        {event.bannerUrl && (
          <div className="absolute inset-0">
            <SafeImage src={event.bannerUrl} alt="" priority sizes="(min-width: 1152px) 1152px, 100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#091426] via-[#091426]/70 to-[#091426]/20" />
          </div>
        )}
        <div className={cn('relative flex flex-col gap-4 px-6 sm:px-10', event.bannerUrl ? 'pb-8 pt-28 sm:pt-40' : 'py-10 sm:py-14')}>
          <span className={cn('w-fit rounded-full px-3 py-1 text-xs font-semibold', PHASE_TONE_CLASS[badge.tone])}>{badge.label}</span>
          <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-5xl">{event.name}</h1>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden="true" /> {daysSummary(event.days)}</span>
            {event.venue && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden="true" /> {event.venue}</span>}
            <span className="inline-flex items-center gap-1.5"><StoreIcon className="h-4 w-4" aria-hidden="true" /> {event.stores.length} {event.stores.length === 1 ? 'business' : 'businesses'}</span>
          </div>
        </div>
      </header>

      {(event.description || event.days.length > 1 || event.applications.open) && (
        <section className="grid gap-6 md:grid-cols-[1fr_auto]">
          {event.description ? (
            <p className="max-w-[65ch] whitespace-pre-line text-muted-foreground">{event.description}</p>
          ) : <span />}
          <div className="flex flex-col gap-3 md:items-end">
            {event.days.length > 1 && (
              <ul className="space-y-1 text-sm tabular-nums text-muted-foreground md:text-right" aria-label="Event days">
                {event.days.map((d) => <li key={d.date}>{dayWithHours(d)}</li>)}
              </ul>
            )}
            {event.applications.open && (
              <Link href={joinPath(slug)} className="text-sm font-medium text-primary hover:underline">Selling something? Apply to sell here</Link>
            )}
          </div>
        </section>
      )}

      {event.schedule.phase === 'ENDED' && (
        <p className="rounded-2xl bg-muted px-5 py-4 text-sm text-muted-foreground">
          {event.name} has ended. You can still buy from the businesses below: each one has its own store on Shelflyd.
        </p>
      )}

      {event.stores.length === 0 ? (
        <div className="rounded-3xl bg-muted/60 px-6 py-16 text-center">
          <StoreIcon className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-medium">The businesses for {event.name} are being confirmed.</p>
          <p className="mt-1 text-sm text-muted-foreground">Check back soon to see who&apos;s selling.</p>
        </div>
      ) : (
        <>
          <section aria-labelledby="stores-title" className="space-y-3">
            <h2 id="stores-title" className="text-lg font-semibold">Who&apos;s selling</h2>
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1">
              {event.stores.map((s) => (
                <StoreChip key={s.id} store={s} selected={store === s.id} onClick={() => setStore(store === s.id ? null : s.id)} />
              ))}
            </div>
          </section>

          <section aria-labelledby="products-title" className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="products-title" className="text-lg font-semibold">
                {selectedStore ? `From ${selectedStore.name}` : 'Everything at the event'}
                {!products.isLoading && <span className="ml-2 text-sm font-normal text-muted-foreground tabular-nums">{total}</span>}
              </h2>
              <div className="relative sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" className="pl-9" aria-label="Search products" />
              </div>
            </div>

            {(event.categories.length > 1 || filtering) && (
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
                <Chip active={!category} onClick={() => setCategory('')}>All</Chip>
                {event.categories.map((c) => (
                  <Chip key={c.name} active={category === c.name} onClick={() => setCategory(category === c.name ? '' : c.name)}>{c.name}</Chip>
                ))}
                {filtering && (
                  <button type="button" onClick={() => { setSearch(''); setQ(''); setCategory(''); setStore(null); }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">
                    <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear
                  </button>
                )}
              </div>
            )}

            {products.isLoading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
              </div>
            ) : items.length === 0 ? (
              <p className="rounded-2xl bg-muted/60 px-6 py-12 text-center text-sm text-muted-foreground">
                Nothing matches{q ? ` “${q}”` : ''}. Try another search or category.
              </p>
            ) : (
              <>
                <div className={cn('grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 transition-opacity', products.isPlaceholderData && 'opacity-60')}>
                  {items.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
                {products.hasNextPage && (
                  <div className="flex justify-center">
                    <Button variant="outline" onClick={() => products.fetchNextPage()} disabled={products.isFetchingNextPage}>
                      {products.isFetchingNextPage ? 'Loading…' : 'Show more'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function StoreChip({ store, selected, onClick }: { store: EventStore; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'flex min-w-48 shrink-0 items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors',
        selected ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40',
      )}
    >
      <BusinessAvatar business={{ name: store.name, logo: store.logo, themeColor: null }} size={36} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{store.name}</span>
        <span className="block text-xs text-muted-foreground tabular-nums">{store.productCount} {store.productCount === 1 ? 'product' : 'products'}</span>
      </span>
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-muted/70',
      )}
    >
      {children}
    </button>
  );
}
