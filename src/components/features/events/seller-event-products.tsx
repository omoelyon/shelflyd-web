'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Package } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiError } from '@/lib/utils';

/** Which of the store's products show in the event market: untick what you aren't bringing. It stays on your own store. */
export default function SellerEventProducts({ slug, canEdit }: { slug: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['seller-event-products', slug], queryFn: () => eventsApi.sellerProducts(slug) });
  const [draft, setDraft] = useState<Set<number> | null>(null);
  const [filter, setFilter] = useState('');

  const saved = useMemo(() => new Set((data?.products ?? []).filter((p) => !p.shown).map((p) => p.id)), [data]);
  const hidden = draft ?? saved;
  const changed = draft !== null && (draft.size !== saved.size || [...draft].some((id) => !saved.has(id)));

  const save = useMutation({
    mutationFn: () => eventsApi.setSellerProducts(slug, [...hidden]),
    onSuccess: (next) => {
      qc.setQueryData(['seller-event-products', slug], next);
      setDraft(null);
      toast.success(`Saved. ${next.shown} ${next.shown === 1 ? 'product shows' : 'products show'} at the event.`);
    },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t save. Try again.')),
  });

  const toggle = (id: number) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setDraft(next);
  };

  const products = (data?.products ?? []).filter((p) => !filter.trim() || p.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const total = data?.products.length ?? 0;
  const shown = total - hidden.size;

  return (
    <section aria-labelledby="event-products" className="space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <div>
        <h2 id="event-products" className="text-base font-semibold text-(--d-ink)">Products at the event</h2>
        <p className="mt-0.5 text-sm text-(--d-muted)">
          Untick anything you aren&apos;t bringing. It won&apos;t show in the event market, but stays on your store.
        </p>
      </div>
      {isLoading ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : total === 0 ? (
        <p className="text-sm text-(--d-muted)">Add products to your store first.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-(--d-muted) tabular-nums">{shown} of {total} showing</p>
            {total > 8 && (
              <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find a product" aria-label="Find a product" className="max-w-56" />
            )}
          </div>
          <ul className="max-h-96 divide-y divide-(--d-line) overflow-y-auto rounded-xl bg-(--d-muted-bg)">
            {products.map((p) => {
              const on = !hidden.has(p.id);
              return (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5">
                    <input type="checkbox" checked={on} disabled={!canEdit} onChange={() => toggle(p.id)} aria-label={`Show ${p.name} at the event`} className="h-4 w-4 accent-(--d-accent)" />
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- a small thumbnail of the seller's own product
                      <img src={p.image} alt="" className="h-9 w-9 rounded-md object-cover" />
                    ) : (
                      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-(--d-surface) text-(--d-faint)"><Package className="h-4 w-4" aria-hidden="true" /></span>
                    )}
                    <span className={on ? 'text-sm text-(--d-ink)' : 'text-sm text-(--d-faint) line-through'}>{p.name}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {canEdit ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => save.mutate()} disabled={!changed || save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button>
              {changed && <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>Undo changes</Button>}
            </div>
          ) : (
            <p className="text-xs text-(--d-faint)">Only the store&apos;s owner can change this.</p>
          )}
        </>
      )}
    </section>
  );
}
