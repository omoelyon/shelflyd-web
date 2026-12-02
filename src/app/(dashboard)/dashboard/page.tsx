'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowRight, Check, Copy, ExternalLink, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { businessesApi } from '@/lib/api/businesses';
import { subscriptionApi } from '@/lib/api/subscription';
import { transfersApi } from '@/lib/api/transfers';
import { useThemeStore } from '@/stores/theme.store';
import { useAuthStore } from '@/stores/auth.store';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';
import { storefrontUrl } from '@/lib/storefront/url';
import { formatMoney } from '@/lib/money';
import { cn, formatStatus } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { buttonVariants } from '@/components/ui/button';
import StatusBadge from '@/components/ui/status-badge';
import { SubscriptionBanner } from '@/components/features/dashboard/dashboard-banners';
import { STEP_COPY, STEP_ORDER } from '@/components/features/dashboard/setup-checklist';
import BriefCard from '@/components/features/analytics/brief-card';
import type { SetupStepKey } from '@/types';

interface Task {
  key: string;
  text: string;
  hint?: string;
  href: string;
}

/**
 * The seller's home: who and where (store name, link), what needs them now (one list), the numbers that matter,
 * and their latest orders. Everything else lives one click away in the sidebar.
 */
export default function DashboardPage() {
  const loadFromBusiness = useThemeStore((s) => s.loadFromBusiness);
  const user = useAuthStore((s) => s.user);
  const { access, can, isOwner } = useMyAccess();
  const { features } = useMyFeatures();
  const money = can('FINANCE_VIEW');
  const seeOrders = can('ORDERS_VIEW');
  const transferOnly = features.ONLINE_PAYMENTS === false && features.BANK_TRANSFER !== false;

  const { data: business, isLoading: bizLoading } = useQuery({ queryKey: ['business-profile'], queryFn: businessesApi.getProfile });
  const { data: subscription } = useQuery({ queryKey: ['subscription'], queryFn: subscriptionApi.get, retry: false, enabled: !!access?.owner });
  const { data: setupStatus } = useQuery({ queryKey: ['setup-status'], queryFn: businessesApi.getSetupStatus, retry: false });
  const { data: stats, isLoading: statsLoading } = useQuery({ queryKey: ['business-stats'], queryFn: businessesApi.getStats, enabled: money });
  const { data: ordersPage, isLoading: ordersLoading } = useQuery({
    queryKey: ['business-orders', 0],
    queryFn: () => businessesApi.getOrders(0, 5),
    enabled: seeOrders,
  });
  const { data: awaitingTransfers = 0 } = useQuery({
    queryKey: ['transfers-count'],
    queryFn: transfersApi.count,
    enabled: money && features.BANK_TRANSFER !== false,
  });
  const { data: bankTransfer } = useQuery({ queryKey: ['bank-transfer'], queryFn: transfersApi.settings, enabled: isOwner && transferOnly, retry: false });

  useEffect(() => {
    if (business) loadFromBusiness(business);
  }, [business, loadFromBusiness]);

  // One list of what needs the seller, most urgent first.
  const tasks: Task[] = [];
  if (stats && stats.processingOrders > 0) {
    tasks.push({ key: 'orders', text: `${stats.processingOrders} order${stats.processingOrders === 1 ? '' : 's'} to prepare`, href: '/dashboard/orders' });
  }
  if (awaitingTransfers > 0) {
    tasks.push({ key: 'transfers', text: `${awaitingTransfers} bank transfer${awaitingTransfers === 1 ? '' : 's'} to confirm`, hint: 'Check your bank first', href: '/dashboard/transfers' });
  }
  if (isOwner && setupStatus) {
    for (const key of STEP_ORDER) {
      const step = setupStatus.steps.find((s) => s.key === key);
      if (!step || key === 'store') continue;
      // While online payments are off, customers pay sellers by transfer: bank details matter, not a payout account.
      if (key === 'payout' && transferOnly) {
        if (bankTransfer && !bankTransfer.enabled) {
          tasks.push({ key, text: 'Add your bank details', hint: 'So customers can pay you', href: '/dashboard/settings/bank-transfer' });
        }
        continue;
      }
      if (!step.done) {
        const copy = STEP_COPY[key as SetupStepKey];
        tasks.push({ key, text: copy.title, hint: step.required ? undefined : 'Optional', href: copy.href });
      }
    }
  }

  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();

  const copyLink = async () => {
    if (!business) return;
    try {
      await navigator.clipboard.writeText(storefrontUrl(business.slug));
      toast.success('Store link copied');
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <SubscriptionBanner subscription={subscription} />

      {/* Who and where */}
      {bizLoading || !business ? (
        <Skeleton className="h-16 w-80 rounded-xl" />
      ) : (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm text-[#64748b]">{greeting}{user?.firstName ? `, ${user.firstName}` : ''}</p>
            <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-[#091426] font-heading">{business.name}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-[#64748b]">
              <span className={cn('h-2 w-2 rounded-full', business.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-amber-500')} aria-hidden="true" />
              {business.status === 'ACTIVE' ? 'Open' : formatStatus(business.status)}
              <span aria-hidden="true">·</span>
              <span className="truncate">{storefrontUrl(business.slug).replace(/^https?:\/\//, '')}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={copyLink} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-9 text-[#475569]')}>
              <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Copy link
            </button>
            <a href={storefrontUrl(business.slug)} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9')}>
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> View store
            </a>
            {can('PRODUCTS_MANAGE') && (
              <Link href="/dashboard/products/new" className={cn(buttonVariants({ size: 'sm' }), 'h-9 bg-[#091426] text-white hover:bg-[#091426]/90')}>
                <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Add product
              </Link>
            )}
          </div>
        </header>
      )}

      {/* What needs you */}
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
              <li key={t.key}>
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

      {/* The numbers that matter */}
      {money && (
        <section aria-label="Your numbers" className="grid grid-cols-3 divide-x divide-[#eef2f6] rounded-2xl border border-[#eef2f6] bg-white">
          {statsLoading || !stats ? (
            Array.from({ length: 3 }).map((_, i) => <div key={i} className="p-5"><Skeleton className="h-12" /></div>)
          ) : (
            [
              { label: 'Total earned', value: formatMoney(stats.totalRevenue), href: '/dashboard/earnings' },
              { label: 'Orders', value: stats.totalOrders.toLocaleString(), href: '/dashboard/orders' },
              { label: 'Completed', value: stats.completedOrders.toLocaleString(), href: '/dashboard/orders' },
            ].map((n) => (
              <Link key={n.label} href={n.href} className="p-4 transition-colors hover:bg-[#f8fafc] sm:p-5">
                <p className="text-xs text-[#64748b]">{n.label}</p>
                <p className="mt-1 truncate text-xl font-bold tabular-nums text-[#091426] sm:text-2xl">{n.value}</p>
              </Link>
            ))
          )}
        </section>
      )}

      {/* Latest orders */}
      {seeOrders && (
        <section aria-labelledby="recent-orders">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent-orders" className="text-sm font-semibold text-[#091426]">Recent orders</h2>
            <Link href="/dashboard/orders" className="text-xs font-medium text-[#0058be] hover:underline">View all</Link>
          </div>
          {ordersLoading ? (
            <Skeleton className="h-40 rounded-2xl" />
          ) : !ordersPage?.content?.length ? (
            <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white px-6 py-10 text-center">
              <p className="text-sm font-medium text-[#091426]">No orders yet</p>
              <p className="mt-1 text-sm text-[#64748b]">Share your store link on WhatsApp and social media. New orders show up here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#eef2f6] overflow-hidden rounded-2xl border border-[#eef2f6] bg-white">
              {ordersPage.content.map((order) => (
                <li key={order.id}>
                  <Link href={`/dashboard/orders/${order.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#f8fafc]">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#091426]">
                        Order #{order.id}
                        {order.buyerName && <span className="font-normal text-[#64748b]"> · {order.buyerName}</span>}
                      </p>
                      <p className="text-xs text-[#94a3b8]">
                        {order.orderType === 'PICKUP' ? 'Pickup' : 'Delivery'} · {format(new Date(String(order.createdAt).replace(' ', 'T')), 'd MMM, h:mm a')}
                      </p>
                    </div>
                    {order.itemsTotal != null && <span className="hidden text-sm tabular-nums text-[#091426] sm:inline">{formatMoney(order.itemsTotal)}</span>}
                    <StatusBadge status={order.status} type="order" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Yesterday's numbers and the morning email, for those who like a daily summary */}
      {money && <BriefCard />}
    </div>
  );
}
