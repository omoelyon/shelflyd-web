'use client';

import { useQuery } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { platformPaymentsApi } from '@/lib/api/platform-payments';
import Link from 'next/link';
import { formatStatus } from '@/lib/utils';

export default function AdminPage() {
  const { data: businesses, isLoading } = useQuery({
    queryKey: ['admin-businesses'],
    queryFn: businessesApi.adminListAll,
  });

  const stats = businesses
    ? {
        total: businesses.length,
        active: businesses.filter((b) => b.status === 'ACTIVE').length,
        pending: businesses.filter((b) => b.status === 'PENDING').length,
        suspended: businesses.filter((b) => b.status === 'SUSPENDED').length,
      }
    : null;

  // What needs an admin now, most urgent first.
  const { data: awaitingPayments = 0 } = useQuery({ queryKey: ['admin-platform-payments-count'], queryFn: platformPaymentsApi.adminCount });
  const tasks = [
    awaitingPayments > 0 && { text: `${awaitingPayments} seller payment${awaitingPayments === 1 ? '' : 's'} to confirm`, hint: 'Check the company account first', href: '/admin/platform-payments' },
    stats && stats.pending > 0 && { text: `${stats.pending} store${stats.pending === 1 ? '' : 's'} waiting for approval`, href: '/admin/businesses' },
  ].filter(Boolean) as { text: string; hint?: string; href: string }[];

  return (
    <div className="max-w-5xl space-y-8">
      <h1 className="text-2xl font-bold text-[#091426] font-heading">Overview</h1>

      <section aria-labelledby="needs-you">
        <h2 id="needs-you" className="mb-3 text-sm font-semibold text-[#091426]">Needs you</h2>
        {tasks.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-[#eef2f6] bg-white px-5 py-4 text-sm text-[#64748b]">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check className="h-4 w-4" aria-hidden="true" /></span>
            You&apos;re all caught up.
          </div>
        ) : (
          <ul className="divide-y divide-[#eef2f6] overflow-hidden rounded-2xl border border-[#eef2f6] bg-white">
            {tasks.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-[#f8fafc]">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0058be]" aria-hidden="true" />
                  <span className="flex-1 text-sm font-medium text-[#091426]">{t.text}</span>
                  {t.hint && <span className="hidden text-xs text-[#94a3b8] sm:inline">{t.hint}</span>}
                  <ArrowRight className="h-4 w-4 text-[#94a3b8] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Stores" className="grid grid-cols-2 divide-[#eef2f6] rounded-2xl border border-[#eef2f6] bg-white sm:grid-cols-4 sm:divide-x">
        {isLoading || !stats ? (
          Array.from({ length: 4 }).map((_, i) => <div key={i} className="p-5"><Skeleton className="h-12" /></div>)
        ) : (
          [
            { label: 'Stores', value: stats.total },
            { label: 'Active', value: stats.active },
            { label: 'Waiting for approval', value: stats.pending },
            { label: 'Suspended', value: stats.suspended },
          ].map((n) => (
            <Link key={n.label} href="/admin/businesses" className="p-4 transition-colors hover:bg-[#f8fafc] sm:p-5">
              <p className="text-xs text-[#64748b]">{n.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#091426]">{n.value}</p>
            </Link>
          ))
        )}
      </section>

      {businesses && businesses.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2
              className="text-sm font-bold text-[#091426]"
              style={{ fontFamily: 'var(--font-manrope)' }}
            >
              Newest stores
            </h2>
            <Link
              href="/admin/businesses"
              className="text-xs font-medium text-[#0058be] hover:text-[#091426] transition-colors inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="bg-white rounded-2xl shadow-card-md overflow-hidden">
            {businesses.slice(0, 5).map((biz, idx) => (
              <div
                key={biz.id}
                className={`flex items-center justify-between px-5 py-3.5 hover:bg-[#f8fafc] transition-colors ${
                  idx < Math.min(4, businesses.length - 1) ? 'border-b border-[#f1f5f9]' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                    style={{ backgroundColor: biz.themeColor ?? '#091426' }}
                  >
                    {biz.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#0b1c30]">{biz.name}</p>
                    <p className="text-xs text-[#64748b]">{biz.slug}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                    biz.status === 'ACTIVE'
                      ? 'bg-emerald-50 text-emerald-700'
                      : biz.status === 'PENDING'
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-red-50 text-red-700'
                  }`}
                >
                  {formatStatus(biz.status)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
