'use client';

import { useQuery } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { platformPaymentsApi } from '@/lib/api/platform-payments';
import { ordersApi } from '@/lib/api/orders';
import { paymentsApi } from '@/lib/api/payments';
import { featuresApi } from '@/lib/api/features';
import { adminIdentityApi } from '@/lib/api/verification';
import Link from 'next/link';
import { formatStatus } from '@/lib/utils';

export default function AdminPage() {
  const { data: businesses } = useQuery({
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
  const { data: orders } = useQuery({ queryKey: ['admin-orders-count'], queryFn: () => ordersApi.adminList(0, 1) });
  const { data: payments } = useQuery({ queryKey: ['admin-payments-summary'], queryFn: paymentsApi.adminSummary });
  const { data: features } = useQuery({ queryKey: ['admin-features'], queryFn: featuresApi.admin });
  // In words: how shoppers can pay stores right now (what's switched on and set up).
  const liveLine = (() => {
    if (!features) return null;
    const live = (k: string) => features.features.some((f) => f.key === k && f.enabled && !f.setupProblem);
    const ways = [live('ONLINE_PAYMENTS') && live('PAYSTACK') && 'Paystack', live('BANK_TRANSFER') && 'bank transfer'].filter(Boolean);
    return ways.length ? `Shoppers pay by ${ways.join(' and ')}` : 'No way to pay is switched on';
  })();
  const { data: awaitingPayments = 0 } = useQuery({ queryKey: ['admin-platform-payments-count'], queryFn: platformPaymentsApi.adminCount });
  const { data: idReviews = 0 } = useQuery({ queryKey: ['admin-identity-count'], queryFn: adminIdentityApi.count });
  const tasks = [
    awaitingPayments > 0 && { text: `${awaitingPayments} seller payment${awaitingPayments === 1 ? '' : 's'} to confirm`, hint: 'Check the company account first', href: '/admin/platform-payments' },
    idReviews > 0 && { text: `${idReviews} ID check${idReviews === 1 ? '' : 's'} to review`, hint: 'Names that don’t match the account', href: '/admin/identity' },
    stats && stats.pending > 0 && { text: `${stats.pending} store${stats.pending === 1 ? '' : 's'} waiting for approval`, href: '/admin/businesses' },
  ].filter(Boolean) as { text: string; hint?: string; href: string }[];

  return (
    <div className="max-w-5xl space-y-8">
      {/* ── Shelflyd, live: the whole platform at a glance, and how money can move right now ── */}
      <section className="relative overflow-hidden rounded-3xl bg-(--d-hero) text-white ring-1 ring-white/5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '36px 36px' }}
        />
        <div className="relative p-6 sm:p-8">
          <p className="text-sm text-white/60">Shelflyd, live</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight font-heading">Overview</h1>
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Stores open', value: stats?.active },
              { label: 'Orders', value: orders?.totalElements },
              { label: 'Payments paid', value: payments?.paid },
              { label: 'Waiting for approval', value: stats?.pending },
            ].map((n) => (
              <div key={n.label} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                <dt className="text-xs text-white/55">{n.label}</dt>
                <dd className="mt-1 font-mono text-2xl font-bold tabular-nums">{n.value ?? '—'}</dd>
              </div>
            ))}
          </dl>
          {liveLine && (
            <Link href="/admin/features" data-tour="admin-live" className="mt-5 inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs text-white/80 hover:bg-white/15">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="truncate">{liveLine}</span>
              <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <section aria-labelledby="needs-you" data-tour="admin-needs-you">
        <h2 id="needs-you" className="mb-3 text-sm font-semibold text-(--d-ink)">Needs you</h2>
        {tasks.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-(--d-line) bg-(--d-surface) px-5 py-4 text-sm text-(--d-muted)">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check className="h-4 w-4" aria-hidden="true" /></span>
            You&apos;re all caught up.
          </div>
        ) : (
          <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
            {tasks.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-(--d-surface-2)">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-(--d-accent-strong)" aria-hidden="true" />
                  <span className="flex-1 text-sm font-medium text-(--d-ink)">{t.text}</span>
                  {t.hint && <span className="hidden text-xs text-(--d-faint) sm:inline">{t.hint}</span>}
                  <ArrowRight className="h-4 w-4 text-(--d-faint) transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>


      {businesses && businesses.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2
              className="text-sm font-bold text-(--d-ink)"
              style={{ fontFamily: 'var(--font-manrope)' }}
            >
              Newest stores
            </h2>
            <Link
              href="/admin/businesses"
              className="text-xs font-medium text-(--d-accent) hover:text-(--d-ink) transition-colors inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="bg-(--d-surface) rounded-2xl shadow-card-md overflow-hidden">
            {businesses.slice(0, 5).map((biz, idx) => (
              <div
                key={biz.id}
                className={`flex items-center justify-between px-5 py-3.5 hover:bg-(--d-surface-2) transition-colors ${
                  idx < Math.min(4, businesses.length - 1) ? 'border-b border-(--d-line)' : ''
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
                    <p className="text-sm font-medium text-(--d-ink)">{biz.name}</p>
                    <p className="text-xs text-(--d-muted)">{biz.slug}</p>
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
