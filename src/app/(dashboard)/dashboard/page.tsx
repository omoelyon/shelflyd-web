'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { format, subDays } from 'date-fns';
import { ArrowRight, Check, Copy, ExternalLink, Landmark, Plus, Package, Store } from 'lucide-react';
import { toast } from 'sonner';
import { businessesApi } from '@/lib/api/businesses';
import { subscriptionApi } from '@/lib/api/subscription';
import { transfersApi } from '@/lib/api/transfers';
import { refundRepaymentsApi } from '@/lib/api/refund-repayments';
import { payoutApi } from '@/lib/api/payout';
import { useThemeStore } from '@/stores/theme.store';
import { useAuthStore } from '@/stores/auth.store';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';
import { storefrontUrl } from '@/lib/storefront/url';
import { formatMoney } from '@/lib/money';
import { productImages } from '@/lib/product-images';
import { canOptimizeImage } from '@/lib/image';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import StatusBadge from '@/components/ui/status-badge';
import { SubscriptionBanner } from '@/components/features/dashboard/dashboard-banners';
import { STEP_COPY, STEP_ORDER } from '@/components/features/dashboard/setup-checklist';
import { WelcomeSteps, isWelcomeRun } from '@/components/features/dashboard/welcome-steps';
import BriefCard from '@/components/features/analytics/brief-card';
import type { BusinessStats, RevenueDataPoint, SetupStepKey } from '@/types';

interface Task {
  key: string;
  text: string;
  hint?: string;
  href: string;
}

const naira = (n: number) => formatMoney(n);
const parseDate = (s: string) => new Date(String(s).replace(' ', 'T'));

/**
 * The seller's home. Shelflyd turns products into a live store where orders and money come in, so the page shows
 * exactly that: the store, live (link, today's sales, a glimpse of the shop); where orders are in their journey;
 * where the money goes; and what needs the seller now.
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
  const { data: stats } = useQuery({ queryKey: ['business-stats'], queryFn: businessesApi.getStats, enabled: money });
  const { data: history } = useQuery({ queryKey: ['revenue-history', 30], queryFn: () => businessesApi.getRevenueHistory(30), enabled: money });
  const { data: products } = useQuery({ queryKey: ['business-products', 'peek'], queryFn: () => businessesApi.getProducts(0, 3) });
  const { data: ordersPage, isLoading: ordersLoading } = useQuery({
    queryKey: ['business-orders', 0],
    queryFn: () => businessesApi.getOrders(0, 5),
    enabled: seeOrders,
  });
  const { data: awaitingTransfers = 0 } = useQuery({ queryKey: ['transfers-count'], queryFn: transfersApi.count, enabled: money && features.BANK_TRANSFER !== false });
  const { data: bankTransfer } = useQuery({ queryKey: ['bank-transfer'], queryFn: transfersApi.settings, enabled: isOwner, retry: false });
  const { data: payoutAccount } = useQuery({ queryKey: ['payout-account'], queryFn: payoutApi.getAccount, enabled: isOwner && !transferOnly, retry: false });
  const { data: repayments } = useQuery({ queryKey: ['refund-repayments'], queryFn: refundRepaymentsApi.mine, enabled: money, retry: false });

  useEffect(() => {
    if (business) loadFromBusiness(business);
  }, [business, loadFromBusiness]);

  // The end of a new seller's first run (product added, payment set up or skipped): share the link.
  const [welcome] = useState(isWelcomeRun);
  const canBePaid = setupStatus?.steps.find((s) => s.key === 'payout')?.done !== false;

  const tasks: Task[] = [];
  // A refund the store owes back: overdue first of all (the store is paused until it's paid).
  if (repayments && repayments.overdue > 0) {
    tasks.push({ key: 'repayment', text: `Pay ${naira(repayments.overdue)} refund repayment`, hint: 'Your store takes no new orders until it’s paid',
      href: repayments.payReference ? `/dashboard/pay/${repayments.payReference}` : '/dashboard/payments#repayments' });
  } else if (repayments && repayments.owed > 0) {
    tasks.push({ key: 'repayment', text: `${naira(repayments.owed)} from a refund is being repaid`, hint: 'Taken from your next card sales',
      href: '/dashboard/payments#repayments' });
  }
  if (stats && stats.processingOrders - stats.readyForPickupOrders > 0) {
    const n = stats.processingOrders - stats.readyForPickupOrders;
    tasks.push({ key: 'orders', text: `${n} order${n === 1 ? '' : 's'} to prepare`, href: '/dashboard/orders' });
  }
  if (awaitingTransfers > 0) {
    tasks.push({ key: 'transfers', text: `${awaitingTransfers} bank transfer${awaitingTransfers === 1 ? '' : 's'} to confirm`, hint: 'Check your bank first', href: '/dashboard/transfers' });
  }
  if (isOwner && setupStatus) {
    for (const key of STEP_ORDER) {
      const step = setupStatus.steps.find((s) => s.key === key);
      if (!step || key === 'store' || step.done) continue;
      if (key === 'payout' && transferOnly) {
        tasks.push({ key, text: 'Add your bank details', hint: 'So customers can pay you', href: '/dashboard/settings/bank-transfer' });
        continue;
      }
      const copy = STEP_COPY[key as SetupStepKey];
      tasks.push({ key, text: copy.title, hint: step.required ? undefined : 'Optional', href: copy.href });
    }
  }

  const link = business ? storefrontUrl(business.slug) : '';
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Store link copied');
    } catch {
      toast.error("Couldn't copy the link.");
    }
  };
  const whatsapp = business ? `https://wa.me/?text=${encodeURIComponent(`Shop ${business.name} online: ${link}`)}` : '#';

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <SubscriptionBanner subscription={subscription} />

      {welcome && business && (
        <WelcomeSteps
          current={3}
          text={
            canBePaid
              ? 'Your store is ready to take orders. Share your link below on WhatsApp, Instagram or anywhere your customers are.'
              : 'Share your link below. Customers can look around, but they can’t pay you until you add your bank details (see Needs you, below).'
          }
        />
      )}

      {/* ── Your store, live ── */}
      {bizLoading || !business ? (
        <Skeleton className="h-64 rounded-3xl" />
      ) : (
        <section className="relative overflow-hidden rounded-3xl bg-(--d-hero) text-white ring-1 ring-white/5">
          {/* A faint grid, like a ledger: the store is open and things are moving through it. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '36px 36px' }}
          />
          <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_260px] lg:items-center">
            <div className="min-w-0" data-tour="store-link">
              <p className="text-sm text-white/60">{greeting()}{user?.firstName ? `, ${user.firstName}` : ''}</p>
              <h1 className="mt-1 truncate text-3xl font-bold tracking-tight font-heading">{business.name}</h1>
              <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/80">
                <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', business.status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400')} aria-hidden="true" />
                <span className="truncate">{link.replace(/^https?:\/\//, '')}</span>
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25d366] px-3.5 text-sm font-semibold text-[#06281a] hover:opacity-90">
                  Share on WhatsApp
                </a>
                <button type="button" onClick={copyLink} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3.5 text-sm font-medium hover:bg-white/15">
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" /> Copy link
                </button>
                <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-3.5 text-sm font-medium hover:bg-white/15">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> View store
                </a>
              </div>
            </div>

            {money ? <SalesPulse history={history} stats={stats} /> : <div />}

            <StorePeek name={business.name} logo={business.logo} products={products?.content ?? []} canAdd={can('PRODUCTS_MANAGE')} />
          </div>
        </section>
      )}

      {/* ── Where orders are ── */}
      {seeOrders && stats && <OrderFlow stats={stats} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* ── What needs you ── */}
          <section aria-labelledby="needs-you" data-tour="needs-you">
            <h2 id="needs-you" className="mb-3 text-sm font-semibold text-(--d-ink)">Needs you</h2>
            {tasks.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-(--d-line) bg-(--d-surface) px-5 py-4 text-sm text-(--d-muted)">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><Check className="h-4 w-4" aria-hidden="true" /></span>
                You&apos;re all caught up.
              </div>
            ) : (
              <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
                {tasks.map((t) => (
                  <li key={t.key}>
                    <Link href={t.href} className="group flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-(--d-surface-2)">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-(--d-accent-strong)" aria-hidden="true" />
                      <span className="flex-1 text-sm font-medium text-(--d-ink)">{t.text}</span>
                      {t.hint && <span className="hidden text-xs text-(--d-faint) sm:inline">{t.hint}</span>}
                      <ArrowRight className="h-4 w-4 text-(--d-faint) transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── Latest orders ── */}
          {seeOrders && (
            <section aria-labelledby="recent-orders" data-tour="latest-orders">
              <div className="mb-3 flex items-center justify-between">
                <h2 id="recent-orders" className="text-sm font-semibold text-(--d-ink)">Latest orders</h2>
                <Link href="/dashboard/orders" className="text-xs font-medium text-(--d-accent) hover:underline">All orders</Link>
              </div>
              {ordersLoading ? (
                <Skeleton className="h-40 rounded-2xl" />
              ) : !ordersPage?.content?.length ? (
                <div className="rounded-2xl border border-dashed border-(--d-line-strong) bg-(--d-surface) px-6 py-10 text-center">
                  <p className="text-sm font-medium text-(--d-ink)">Your first order will show up here</p>
                  <p className="mt-1 text-sm text-(--d-muted)">Share your store link on WhatsApp, Instagram and in your status.</p>
                </div>
              ) : (
                <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
                  {ordersPage.content.map((order) => (
                    <li key={order.id}>
                      <Link href={`/dashboard/orders/${order.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-(--d-surface-2)">
                        <span className="w-12 shrink-0 font-mono text-xs text-(--d-faint)">#{order.id}</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-(--d-ink)">{order.buyerName || 'Customer'}</p>
                          <p className="text-xs text-(--d-faint)">
                            {order.orderType === 'PICKUP' ? 'Pickup' : 'Delivery'}
                            {order.pickupLocationName ? ` · ${order.pickupLocationName}` : ''} · {format(parseDate(order.createdAt), 'd MMM, h:mm a')}
                          </p>
                        </div>
                        {order.itemsTotal != null && <span className="hidden text-sm font-semibold tabular-nums text-(--d-ink) sm:inline">{naira(order.itemsTotal)}</span>}
                        <StatusBadge status={order.status} type="order" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* ── Where the money goes ── */}
        {money && (
          <aside className="space-y-6">
            <MoneyPath
              earned={stats?.totalRevenue}
              transferOnly={transferOnly}
              bank={transferOnly
                ? bankTransfer?.enabled ? `${bankTransfer.bankName} ••••${(bankTransfer.accountNumber ?? '').slice(-4)}` : null
                : payoutAccount?.configured ? `${payoutAccount.bankName} ${payoutAccount.accountNumberMasked}` : null}
              setupHref={transferOnly ? '/dashboard/settings/bank-transfer' : '/dashboard/settings/payout'}
            />
            <BriefCard />
          </aside>
        )}
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Today's sales, and the last 14 days as a small line: the store's heartbeat. */
function SalesPulse({ history, stats }: { history: RevenueDataPoint[] | undefined; stats: BusinessStats | undefined }) {
  const series = useMemo(() => {
    const byDay = new Map((history ?? []).map((p) => [p.date, p.revenue]));
    return Array.from({ length: 14 }, (_, i) => {
      const day = format(subDays(new Date(), 13 - i), 'yyyy-MM-dd');
      return byDay.get(day) ?? 0;
    });
  }, [history]);
  const today = series[series.length - 1] ?? 0;
  const week = series.slice(-7).reduce((a, b) => a + b, 0);
  const max = Math.max(...series, 1);
  const points = series.map((v, i) => `${(i / (series.length - 1)) * 100},${36 - (v / max) * 32}`).join(' ');

  return (
    <div className="min-w-0 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
      <p className="text-xs uppercase tracking-wider text-white/50">Today</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{naira(today)}</p>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-3 h-12 w-full" aria-hidden="true">
        <polyline points={`0,40 ${points} 100,40`} fill="rgba(96,165,250,0.15)" stroke="none" />
        <polyline points={points} fill="none" stroke="#60a5fa" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        <circle cx="100" cy={36 - (today / max) * 32} r="1.8" fill="#93c5fd" />
      </svg>
      <div className="mt-3 flex justify-between font-mono text-xs text-white/60">
        <span>7 days · <span className="text-white">{naira(week)}</span></span>
        <span>{stats ? `${stats.totalOrders} orders` : ''}</span>
      </div>
    </div>
  );
}

/** A glimpse of the shop as customers see it: logo, name and the latest products. */
function StorePeek({ name, logo, products, canAdd }: { name: string; logo: string | null | undefined; products: import('@/types').Product[]; canAdd: boolean }) {
  return (
    <div className="hidden rounded-2xl bg-(--d-surface) p-3 text-(--d-ink) shadow-[0_20px_40px_-20px_rgba(0,0,0,0.6)] lg:block">
      <div className="flex items-center gap-2 border-b border-(--d-line) px-1 pb-2.5">
        <span className="relative h-6 w-6 overflow-hidden rounded-md bg-(--d-muted-bg)">
          {logo ? <Image src={logo} alt="" fill sizes="24px" unoptimized={!canOptimizeImage(logo)} className="object-cover" /> : <Store className="absolute inset-0 m-auto h-3.5 w-3.5 text-(--d-faint)" />}
        </span>
        <span className="truncate text-xs font-semibold">{name}</span>
      </div>
      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-xs text-(--d-muted)">
          <Package className="h-5 w-5 text-(--d-faint)" aria-hidden="true" />
          No products yet
          {canAdd && <Link href="/dashboard/products/new" className="font-semibold text-(--d-accent)">Add your first</Link>}
        </div>
      ) : (
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {products.slice(0, 3).map((p) => {
            const img = productImages(p)[0];
            const base = p.prices?.find((x) => x.isBaseUnit) ?? p.prices?.[0];
            return (
              <div key={p.id} className="min-w-0">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-(--d-muted-bg)">
                  {img ? <Image src={img} alt="" fill sizes="80px" unoptimized={!canOptimizeImage(img)} className="object-cover" /> : <Package className="absolute inset-0 m-auto h-4 w-4 text-(--d-faint)" />}
                </div>
                <p className="mt-1 truncate text-[10px] font-medium">{p.name}</p>
                {base && <p className="text-[10px] font-semibold tabular-nums text-(--d-accent)">{naira(base.price)}</p>}
              </div>
            );
          })}
        </div>
      )}
      {canAdd && (
        <Link href="/dashboard/products/new" className="mt-3 flex h-8 items-center justify-center gap-1 rounded-lg bg-(--d-muted-bg) text-xs font-semibold text-(--d-ink) hover:bg-(--d-line-strong)">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add product
        </Link>
      )}
    </div>
  );
}

/** Where every order is in its journey, as one line of stages. Busy stages light up. */
function OrderFlow({ stats }: { stats: BusinessStats }) {
  const preparing = Math.max(0, stats.processingOrders - stats.readyForPickupOrders);
  const stages = [
    { label: 'Preparing', n: preparing, href: '/dashboard/orders?status=PROCESSING' },
    { label: 'Ready for pickup', n: stats.readyForPickupOrders, href: '/dashboard/orders?status=PROCESSING' },
    { label: 'On the way', n: stats.dispatchedOrders, href: '/dashboard/orders?status=DISPATCHED' },
    { label: 'Completed', n: stats.completedOrders, href: '/dashboard/orders?status=COMPLETED' },
  ];
  return (
    <section aria-label="Orders by stage" className="rounded-2xl border border-(--d-line) bg-(--d-surface) p-2">
      <ol className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        {stages.map((s, i) => {
          const busy = s.n > 0 && i < 3;
          return (
            <li key={s.label} className="relative">
              <Link href={s.href} className={cn('flex h-full items-center gap-3 rounded-xl px-4 py-3 transition-colors', busy ? 'bg-(--d-accent-soft) hover:bg-(--d-accent-soft-2)' : 'hover:bg-(--d-surface-2)')}>
                <span className={cn('font-mono text-2xl font-bold tabular-nums', busy ? 'text-(--d-accent)' : 'text-(--d-ink)')}>{s.n}</span>
                <span className="text-xs font-medium leading-tight text-(--d-ink-3)">{s.label}</span>
              </Link>
              {i < stages.length - 1 && (
                <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 text-(--d-faint) sm:block" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Where the money goes: what the seller has earned, and the account it lands in. */
function MoneyPath({ earned, transferOnly, bank, setupHref }: { earned: number | undefined; transferOnly: boolean; bank: string | null; setupHref: string }) {
  return (
    <section aria-labelledby="money" data-tour="money" className="rounded-2xl border border-(--d-line) bg-(--d-surface) p-5">
      <h2 id="money" className="text-sm font-semibold text-(--d-ink)">Your money</h2>
      <p className="mt-3 text-xs text-(--d-muted)">Earned so far</p>
      <p className="text-2xl font-bold tabular-nums text-(--d-ink)">{earned == null ? '—' : naira(earned)}</p>
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-(--d-surface-2) p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--d-surface) text-(--d-accent) ring-1 ring-(--d-line)">
          <Landmark className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 text-xs">
          {bank ? (
            <>
              <p className="truncate font-mono font-semibold text-(--d-ink)">{bank}</p>
              <p className="text-(--d-muted)">{transferOnly ? 'Customers transfer straight to this account' : 'Paystack settles your share here, next working day'}</p>
            </>
          ) : (
            <Link href={setupHref} className="font-semibold text-(--d-accent) hover:underline">
              {transferOnly ? 'Add the account customers pay into' : 'Add your payout account'}
            </Link>
          )}
        </div>
      </div>
      <Link href="/dashboard/earnings" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-(--d-accent) hover:underline">
        Earnings <ArrowRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    </section>
  );
}
