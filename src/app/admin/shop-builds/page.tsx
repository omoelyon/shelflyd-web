'use client';

import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Wand2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/ui/page-header';
import { shopBuilderApi, type ShopBuildStatus } from '@/lib/api/shop-builder';
import { cn } from '@/lib/utils';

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
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_12px_rgba(9,20,38,0.06)]">
        {isLoading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : !data?.length ? (
          <div className="flex flex-col items-center gap-2 p-10 text-center text-sm text-[#64748b]">
            <Wand2 className="h-6 w-6" /> No shop builds yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#f1f5f9] text-left text-[10px] font-bold uppercase tracking-[0.1em] text-[#64748b]">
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
                  <tr key={b.uuid} className="border-b border-[#f8fafc] align-top">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#091426]">{b.businessName}</p>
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
                    <td className="px-5 py-3 whitespace-nowrap text-[#64748b]">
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
