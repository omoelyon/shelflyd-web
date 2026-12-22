'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { Scissors } from 'lucide-react';
import { shortDay, stylesApi } from '@/lib/api/custom-orders';
import { canOptimizeImage } from '@/lib/image';
import { formatMoney } from '@/lib/money';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';

/** The store's made-to-measure styles (nothing is fetched for stores without custom orders). */
export function useStoreStyles() {
  const { slug, info } = useStorefront();
  const enabled = info?.features?.CUSTOM_ORDERS === true;
  const { data } = useQuery({ queryKey: ['storefront-live', slug, 'styles'], queryFn: () => stylesApi.storeStyles(slug), enabled, staleTime: 60_000, meta: { silentError: true } });
  return data?.styles ?? [];
}

/** "Made to measure" on the store's home page: each style with its starting price and when it can be ready. */
export default function StylesBlock() {
  const { slug } = useStorefront();
  const styles = useStoreStyles();
  if (styles.length === 0) return null;
  return (
    <section id="made-to-measure" className="mx-auto max-w-6xl px-4 pt-6 sm:pt-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold sm:text-2xl"><Scissors className="h-5 w-5 text-primary" aria-hidden="true" /> Made to measure</h2>
          <p className="mt-1 text-sm text-muted-foreground">Order a style and have it sewn to your size.</p>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {styles.map((s) => (
          <li key={s.id}>
            <SfLink href={`/storefront/${slug}/styles/${s.id}`} className="group block overflow-hidden rounded-2xl border border-border bg-card transition-shadow hover:shadow-md focus-visible:ring-2 focus-visible:ring-primary">
              <div className="relative aspect-[4/5] bg-muted">
                {s.photos[0] ? (
                  <Image src={s.photos[0]} alt={s.name} fill sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw" className="object-cover transition-transform group-hover:scale-[1.02]" unoptimized={!canOptimizeImage(s.photos[0])} />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground"><Scissors className="h-8 w-8" aria-hidden="true" /></div>
                )}
              </div>
              <div className="space-y-0.5 p-3">
                <p className="truncate font-semibold">{s.name}</p>
                <p className="text-sm">From <span className="font-semibold tabular-nums">{formatMoney(s.fromPrice)}</span></p>
                <p className="text-xs text-muted-foreground">Ready from {shortDay(s.earliest)}</p>
              </div>
            </SfLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
