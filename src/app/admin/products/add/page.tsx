'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Search, Store } from 'lucide-react';
import { businessesApi } from '@/lib/api/businesses';
import { productsApi } from '@/lib/api/products';
import { storefrontUrl } from '@/lib/storefront/url';
import AdminProductForm from '@/components/features/admin/admin-product-form';
import BulkProductUpload from '@/components/features/products/bulk-product-upload';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Business } from '@/types';

/**
 * Shelflyd staff adding products to a store for its owner: pick the store, then add one product or upload a
 * spreadsheet. The store is in the address (?business=12) so a link from the Businesses page opens it directly.
 */
export default function AdminAddProductsPage() {
  // useSearchParams needs a Suspense boundary so the page can still be built ahead of time.
  return <Suspense fallback={null}><AddProducts /></Suspense>;
}

function AddProducts() {
  const router = useRouter();
  const params = useSearchParams();
  const businessId = Number(params.get('business')) || null;
  const mode = params.get('mode') === 'one' ? 'one' : 'bulk';
  const { data: stores, isLoading } = useQuery({ queryKey: ['admin-businesses-all'], queryFn: businessesApi.adminListAll, staleTime: 60_000 });
  const store = stores?.find((b) => b.id === businessId) ?? null;

  const go = (next: { business?: number | null; mode?: 'one' | 'bulk' }) => {
    const q = new URLSearchParams();
    const b = next.business === undefined ? businessId : next.business;
    if (b) q.set('business', String(b));
    if ((next.mode ?? mode) === 'one') q.set('mode', 'one');
    router.replace(`/admin/products/add${q.size ? `?${q}` : ''}`);
  };
  const bulkTarget = useMemo(() => (businessId ? productsApi.adminForStore(businessId).bulk : null), [businessId]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href={store ? `/admin/businesses/${store.id}` : '/admin/businesses'} className="inline-flex items-center gap-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {store ? store.name : 'Businesses'}
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-(--d-ink) font-heading">Add products for a store</h1>
        <p className="mt-1 text-sm text-(--d-muted)">The products become the store’s own and go live straight away, as if the owner had added them.</p>
      </div>

      {isLoading ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : !store ? (
        <StorePicker stores={stores ?? []} onPick={(b) => go({ business: b.id })} />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-(--d-surface) px-5 py-4 shadow-card-md">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-(--d-muted-bg)">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {store.logo ? <img src={store.logo} alt="" className="h-full w-full object-cover" /> : <Store className="h-5 w-5 text-(--d-muted)" aria-hidden="true" />}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-(--d-ink)">{store.name}</p>
                <p className="text-xs text-(--d-muted)">
                  #{store.id} · {store.slug}.shelflyd.shop · {store.status === 'ACTIVE' ? 'Active' : store.status === 'SUSPENDED' ? 'Suspended' : 'Pending'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href={storefrontUrl(store.slug)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-(--d-ink-3) hover:bg-(--d-muted-bg)">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> View store
              </a>
              <button type="button" onClick={() => go({ business: null })} className="rounded-lg px-3 py-1.5 text-sm font-medium text-(--d-accent) hover:bg-(--d-accent-soft)">
                Change store
              </button>
            </div>
          </div>

          {store.status === 'SUSPENDED' && (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
              This store is suspended, so shoppers won’t see these products until it’s approved again.
            </p>
          )}

          <div className="inline-flex rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist" aria-label="How to add">
            {([['bulk', 'Upload a spreadsheet'], ['one', 'Add one product']] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => go({ mode: key })}
                className={cn('rounded-lg px-3.5 py-1.5 font-medium', mode === key ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
                {label}
              </button>
            ))}
          </div>

          {mode === 'one' ? (
            <AdminProductForm key={store.id} businessId={store.id} storeName={store.name} />
          ) : (
            bulkTarget && <BulkProductUpload key={store.id} target={bulkTarget} productsHref={`/admin/businesses/${store.id}?tab=products`} storeName={store.name} />
          )}
        </>
      )}
    </div>
  );
}

function StorePicker({ stores, onPick }: { stores: Business[]; onPick: (b: Business) => void }) {
  const [q, setQ] = useState('');
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? stores.filter((b) => b.name.toLowerCase().includes(t) || b.slug.includes(t) || String(b.id) === t) : stores;
    return [...list].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 30);
  }, [q, stores]);

  return (
    <section className="space-y-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <label htmlFor="store-search" className="text-sm font-semibold text-(--d-ink)">Which store?</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-faint)" aria-hidden="true" />
        <Input id="store-search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Store name, address or #number" className="pl-9" />
      </div>
      <ul className="divide-y divide-(--d-line) overflow-hidden rounded-xl border border-(--d-line)">
        {matches.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => onPick(b)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-(--d-surface-2)">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-(--d-ink)">{b.name}</span>
                <span className="block text-xs text-(--d-muted)">#{b.id} · {b.slug}</span>
              </span>
              <span className="text-xs text-(--d-faint)">{b.status === 'ACTIVE' ? 'Active' : b.status === 'SUSPENDED' ? 'Suspended' : 'Pending'}</span>
            </button>
          </li>
        ))}
        {matches.length === 0 && <li className="px-4 py-6 text-center text-sm text-(--d-muted)">No store matches “{q}”.</li>}
      </ul>
    </section>
  );
}
