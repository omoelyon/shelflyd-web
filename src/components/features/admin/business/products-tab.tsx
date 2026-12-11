'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, ExternalLink, EyeOff, ImageOff, Package } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { businessesApi } from '@/lib/api/businesses';
import { formatNaira } from '@/components/features/inventory/format';
import { storefrontUrl } from '@/lib/storefront/url';
import { cn } from '@/lib/utils';
import type { Product } from '@/types';

const PAGE_SIZE = 40;

const STATUS: Record<string, { label: string; tone: string }> = {
  IN_STOCK: { label: 'In stock', tone: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  LOW_STOCK: { label: 'Low stock', tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  OUT_OF_STOCK: { label: 'Out of stock', tone: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300' },
  COMING_SOON: { label: 'Coming soon', tone: 'bg-sky-50 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300' },
};

function basePrice(p: Product): string {
  const base = p.prices?.find((x) => x.isBaseUnit) ?? p.prices?.[0];
  return base ? `${formatNaira(base.price)} / ${base.unitName}` : 'No price';
}

/** Every product of one store as a grid; clicking one opens its full details in a dialog. */
export default function ProductsTab({ businessId, storeName, slug, total }: {
  businessId: number;
  storeName: string;
  slug: string;
  total: number;
}) {
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Product | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-store-products', businessId, page],
    queryFn: () => businessesApi.adminProducts(businessId, page, PAGE_SIZE),
  });

  return (
    <section aria-label={`${storeName}’s products`} className="space-y-4">
      <p className="text-sm text-(--d-muted)">{total} product{total === 1 ? '' : 's'}, hidden ones included. Click one for its details.</p>
      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      ) : isError ? (
        <p className="rounded-2xl bg-(--d-surface) py-10 text-center text-sm text-(--d-muted) shadow-card-md">We couldn’t load the products. Try again.</p>
      ) : !data?.content.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-(--d-surface) py-12 text-center text-sm text-(--d-muted) shadow-card-md">
          <Package className="h-8 w-8" aria-hidden="true" /> This store has no products yet.
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {data.content.map((p) => {
            const status = STATUS[p.status] ?? STATUS.IN_STOCK;
            return (
              <li key={p.id}>
                <button type="button" onClick={() => setSelected(p)}
                  className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-(--d-line) bg-(--d-surface) text-left transition-colors hover:border-(--d-accent)">
                  <span className="relative block aspect-square w-full bg-(--d-surface-2)">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-(--d-faint)"><ImageOff className="h-6 w-6" aria-hidden="true" /></span>
                    )}
                    {p.hidden && (
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col gap-1 p-3">
                    <span className="line-clamp-2 text-sm font-medium text-(--d-ink)">{p.name}</span>
                    <span className="text-sm tabular-nums text-(--d-ink-2)">{basePrice(p)}</span>
                    <span className={cn('mt-auto w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold', status.tone)}>{status.label}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {data && <Pager page={page} totalPages={data.totalPages} onPage={setPage} />}

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <DialogContent className="max-h-[88dvh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="text-base">{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && <ProductDetail key={selected.id} product={selected} slug={slug} />}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** Previous / next for a paged list. Nothing when there's one page. */
export function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 text-sm">
      <span className="text-(--d-muted)">Page {page + 1} of {totalPages}</span>
      <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page"
        className="rounded-lg p-1.5 text-(--d-ink-3) hover:bg-(--d-muted-bg) disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
      <button type="button" disabled={page + 1 >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page"
        className="rounded-lg p-1.5 text-(--d-ink-3) hover:bg-(--d-muted-bg) disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

function ProductDetail({ product: p, slug }: { product: Product; slug: string }) {
  const photos = p.images?.length ? p.images : p.image ? [p.image] : [];
  const [shown, setShown] = useState(0);
  const status = STATUS[p.status] ?? STATUS.IN_STOCK;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-2">
        <div className="aspect-square overflow-hidden rounded-xl bg-(--d-surface-2)">
          {photos[shown] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photos[shown]} alt={p.name} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-(--d-faint)"><ImageOff className="h-8 w-8" aria-hidden="true" /> No photos</div>
          )}
        </div>
        {photos.length > 1 && (
          <div className="flex gap-2">
            {photos.map((src, i) => (
              <button key={src} type="button" onClick={() => setShown(i)} aria-label={`Photo ${i + 1}`} aria-pressed={i === shown}
                className={cn('h-14 w-14 overflow-hidden rounded-lg border-2', i === shown ? 'border-(--d-accent)' : 'border-transparent')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex flex-wrap gap-1.5">
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', status.tone)}>{status.label}</span>
            {p.hidden && <span className="inline-flex items-center gap-1 rounded-full bg-(--d-muted-bg) px-2 py-0.5 text-xs font-semibold text-(--d-ink-3)"><EyeOff className="h-3 w-3" aria-hidden="true" /> Hidden from shoppers</span>}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-(--d-muted)">Prices</p>
          {p.prices?.length ? (
            <ul className="mt-1.5 divide-y divide-(--d-line) rounded-xl border border-(--d-line)">
              {p.prices.map((pr) => (
                <li key={pr.id} className="flex items-center justify-between px-3 py-2 text-sm">
                  <span className="text-(--d-ink-2)">Per {pr.unitName}{pr.isBaseUnit && <span className="ml-1.5 text-xs text-(--d-faint)">(main unit)</span>}</span>
                  <span className="font-semibold tabular-nums text-(--d-ink)">{pr.currency === 'NGN' ? formatNaira(pr.price) : `${pr.currency} ${pr.price.toLocaleString()}`}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1.5 text-sm text-(--d-muted)">No price set.</p>}
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-(--d-muted)">Description</p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-(--d-ink-2)">{p.description || 'No description.'}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-(--d-muted)">Product #</dt><dd className="font-mono text-(--d-ink)">{p.id}</dd></div>
          {p.createdAt && <div><dt className="text-xs text-(--d-muted)">Added</dt><dd className="text-(--d-ink)">{new Date(p.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>}
        </dl>

        {!p.hidden && (
          <a href={storefrontUrl(slug, `/products/${p.id}`)} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-(--d-accent) hover:underline">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> See it in the store
          </a>
        )}
      </div>
    </div>
  );
}
