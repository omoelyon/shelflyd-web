'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Loader2, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/ui/page-header';
import { shopBuilderApi, type ShopBuildPricesView, type ShopBuildStatus } from '@/lib/api/shop-builder';
import { cn, getApiError } from '@/lib/utils';

const STATUS: Record<ShopBuildStatus, { label: string; tone: string }> = {
  AWAITING_PAYMENT: { label: 'Not paid', tone: 'bg-slate-100 text-slate-600' },
  PAYMENT_FAILED: { label: 'Payment failed', tone: 'bg-rose-50 text-rose-700' },
  PAID: { label: 'Paid, queued', tone: 'bg-sky-50 text-sky-700' },
  BUILDING: { label: 'Building', tone: 'bg-sky-50 text-sky-700' },
  READY: { label: 'Ready for review', tone: 'bg-amber-50 text-amber-800' },
  FAILED: { label: 'Stopped, needs retry', tone: 'bg-rose-50 text-rose-700' },
  PUBLISHED: { label: 'Published', tone: 'bg-emerald-50 text-emerald-700' },
};

const naira = (n: number) => `₦${Math.round(n).toLocaleString('en-NG')}`;
const when = (iso: string | null) => (iso ? format(new Date(iso), 'd MMM yyyy, HH:mm') : '—');

/** Every AI shop build: who ordered it, what they paid, and how far it got (Pro builds waiting for review show as "Ready"). */
export default function AdminShopBuildsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-shop-builds'], queryFn: shopBuilderApi.adminList, refetchInterval: 15000 });
  const paid = (data ?? []).filter((b) => !['AWAITING_PAYMENT', 'PAYMENT_FAILED'].includes(b.status));
  const revenue = paid.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="AI shop builds" subtitle={data ? `${paid.length} paid build${paid.length === 1 ? '' : 's'} · ${naira(revenue)} in fees` : 'Shops built by AI for sellers'} />
      <PricesCard />
      <div className="overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : !data?.length ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-(--d-muted)">
            <Wand2 className="h-6 w-6" /> No shop builds yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-(--d-line) text-left text-[10px] font-bold uppercase tracking-[0.1em] text-(--d-muted)">
                  <th className="px-5 py-3">Business</th>
                  <th className="px-3 py-3">Package</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">Products</th>
                  <th className="px-3 py-3 text-right">AI changes</th>
                  <th className="px-5 py-3">Ordered</th>
                </tr>
              </thead>
              <tbody>
                {data.map((b) => (
                  <tr key={b.uuid} className="border-b border-(--d-line) align-top">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-(--d-ink)">{b.businessName}</p>
                      {b.error && <p className="mt-0.5 max-w-xs truncate text-xs text-rose-600" title={b.error}>{b.error}</p>}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {b.tier === 'PRO' ? 'Pro' : 'Starter'} · {naira(b.amount)}
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn('whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium', STATUS[b.status].tone)}>{STATUS[b.status].label}</span>
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{b.productCount}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {b.revisionsUsed}/{b.revisionsAllowed}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-(--d-muted)">
                      {when(b.createdAt)}
                      {b.publishedAt && <p className="text-xs text-emerald-700">Published {when(b.publishedAt)}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/** What sellers pay for each package. Mounted once the current prices have loaded, so the inputs start filled in. */
function PricesCard() {
  const { data } = useQuery({ queryKey: ['admin-shop-build-prices'], queryFn: shopBuilderApi.adminPrices });
  if (!data) return <Skeleton className="h-40 rounded-2xl" />;
  return <PricesForm key={data.changedAt ?? 'default'} view={data} />;
}

function PricesForm({ view }: { view: ShopBuildPricesView }) {
  const qc = useQueryClient();
  const [starter, setStarter] = useState(String(view.prices.shopBuilderStarter));
  const [pro, setPro] = useState(String(view.prices.shopBuilderPro));

  const s = Number(starter);
  const p = Number(pro);
  const problem =
    !Number.isInteger(s) || !Number.isInteger(p) || s < 1000 || p < 1000 || s > 5_000_000 || p > 5_000_000
      ? 'Use whole naira between ₦1,000 and ₦5,000,000.'
      : p < s
        ? 'Pro can’t cost less than Starter.'
        : null;
  const changed = s !== view.prices.shopBuilderStarter || p !== view.prices.shopBuilderPro;

  const save = useMutation({
    mutationFn: () => shopBuilderApi.setAdminPrices({ shopBuilderStarter: s, shopBuilderPro: p }),
    onSuccess: (next) => {
      qc.setQueryData(['admin-shop-build-prices'], next);
      toast.success(`Prices saved: Starter ${naira(next.prices.shopBuilderStarter)}, Pro ${naira(next.prices.shopBuilderPro)}.`);
    },
    onError: (e) => toast.error(getApiError(e, 'Could not save the prices.')),
  });

  return (
    <section className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
      <h2 className="font-semibold text-(--d-ink)">Prices</h2>
      <p className="text-sm text-(--d-muted)">
        What sellers pay for Build with AI. New prices apply to builds ordered from now on; builds already waiting for payment keep their price.
      </p>
      <form
        className="mt-4 flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!problem && changed) save.mutate();
        }}
      >
        <PriceInput id="price-starter" label="Starter (25 products, 1 round of changes)" value={starter} onChange={setStarter} />
        <PriceInput id="price-pro" label="Pro (80 products, 3 rounds of changes)" value={pro} onChange={setPro} />
        <Button type="submit" disabled={!!problem || !changed || save.isPending} className="gap-2">
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Save prices
        </Button>
      </form>
      <p role={problem ? 'alert' : undefined} className={cn('mt-2 text-xs', problem ? 'font-medium text-amber-700' : 'text-(--d-muted)')}>
        {problem ??
          (view.updatedBy
            ? `Last changed by ${view.updatedBy}${view.changedAt ? ` on ${when(view.changedAt)}` : ''}.`
            : `Using the server defaults: Starter ${naira(view.defaults.shopBuilderStarter)}, Pro ${naira(view.defaults.shopBuilderPro)}.`)}
      </p>
    </section>
  );
}

function PriceInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-(--d-muted)">₦</span>
        <Input id={id} type="number" inputMode="numeric" min={1000} max={5000000} step={1000} value={value} onChange={(e) => onChange(e.target.value)} className="w-48 pl-7 tabular-nums" />
      </div>
    </div>
  );
}
