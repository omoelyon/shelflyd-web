'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Check, Circle, ExternalLink, Globe, Landmark, Mail, MapPin, MessageCircle, Package, Phone, Plus, ShieldCheck,
  ShoppingBag, Sparkles, Store, Users, Wallet,
} from 'lucide-react';
import { businessesApi, type AdminBusinessOverview } from '@/lib/api/businesses';
import { storefrontUrl } from '@/lib/storefront/url';
import { formatNaira } from '@/components/features/inventory/format';
import ProductsTab from '@/components/features/admin/business/products-tab';
import OrdersTab from '@/components/features/admin/business/orders-tab';
import PaymentsTab from '@/components/features/admin/business/payments-tab';
import { EventsTab, TeamTab } from '@/components/features/admin/business/people-and-events-tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { SetupStepKey } from '@/types';

/** What each setup step means, from the team's side. */
const STEP_LABEL: Record<SetupStepKey, { done: string; todo: string }> = {
  store: { done: 'Store created', todo: 'Store created' },
  verify: { done: 'Owner confirmed their email', todo: 'Owner hasn’t confirmed their email' },
  identity: { done: 'ID check passed', todo: 'No ID check yet' },
  product: { done: 'Has products', todo: 'No products yet' },
  payout: { done: 'Customers can pay them', todo: 'No way for customers to pay (no bank details)' },
  pickup: { done: 'Pickup address set', todo: 'No pickup address' },
  logo: { done: 'Logo added', todo: 'No logo' },
};

const STATUS_TONE: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  PENDING: 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  SUSPENDED: 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300',
};

const date = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'products', label: 'Products' },
  { key: 'orders', label: 'Orders' },
  { key: 'payments', label: 'Payments' },
  { key: 'team', label: 'Team' },
  { key: 'events', label: 'Events' },
] as const;
type Tab = (typeof TABS)[number]['key'];

/** One store in full, for the Shelflyd team: everything about it lives here, one tab per concern. */
export default function AdminBusinessPage() {
  // useSearchParams (the open tab) needs a Suspense boundary so the page can still be built ahead of time.
  return <Suspense fallback={null}><BusinessPage /></Suspense>;
}

function BusinessPage() {
  const id = Number(useParams<{ id: string }>().id);
  const router = useRouter();
  const params = useSearchParams();
  const wanted = params.get('tab');
  const tab: Tab = TABS.some((t) => t.key === wanted) ? (wanted as Tab) : 'overview';
  const go = (next: Tab) => router.replace(next === 'overview' ? `/admin/businesses/${id}` : `/admin/businesses/${id}?tab=${next}`, { scroll: false });
  const { data: b, isLoading, isError } = useQuery({
    queryKey: ['admin-business', id],
    queryFn: () => businessesApi.adminOverview(id),
    enabled: Number.isFinite(id),
  });
  const { data: preview } = useQuery({
    queryKey: ['admin-store-products', id, 'preview'],
    queryFn: () => businessesApi.adminProducts(id, 0, 6),
    enabled: Number.isFinite(id),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-28 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (isError || !b) {
    return (
      <div className="mx-auto max-w-6xl space-y-3">
        <BackLink />
        <p className="rounded-2xl bg-(--d-surface) p-8 text-center text-sm text-(--d-muted) shadow-card-md">We couldn’t find that business.</p>
      </div>
    );
  }

  const storeLink = storefrontUrl(b.slug, '', b.domain?.status === 'ACTIVE' ? b.domain.hostname : null);
  const required = b.setup.steps.filter((s) => s.required);
  const optional = b.setup.steps.filter((s) => !s.required);
  const percent = Math.round((b.setup.completed / Math.max(1, b.setup.total)) * 100);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BackLink />

      {/* ── Who and where ── */}
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-lg font-bold text-white"
            style={{ background: b.themeColor || 'var(--d-strong)' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.logo ? <img src={b.logo} alt="" className="h-full w-full object-cover" /> : b.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-bold text-(--d-ink) font-heading">{b.name}</h1>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_TONE[b.status])}>
                {b.status === 'ACTIVE' ? 'Active' : b.status === 'SUSPENDED' ? 'Suspended' : 'Pending'}
              </span>
              <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold',
                b.readyToSell ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300')}>
                {b.readyToSell ? 'Can sell' : 'Can’t sell yet'}
              </span>
            </div>
            <p className="mt-1 text-sm text-(--d-muted)">{b.description || 'No description'}</p>
            <p className="mt-1 text-xs text-(--d-faint)">#{b.id} · On Shelflyd since {date(b.createdAt)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={storeLink} target="_blank" rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-(--d-strong) px-3.5 text-sm font-semibold text-white hover:opacity-90">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open storefront
          </a>
          <Link href={`/admin/products/add?business=${b.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-(--d-line) px-3.5 text-sm font-medium text-(--d-ink) hover:bg-(--d-muted-bg)">
            <Plus className="h-4 w-4" aria-hidden="true" /> Add products
          </Link>
        </div>
      </section>

      <nav className="-mx-4 overflow-x-auto px-4" aria-label="Business sections">
        <div className="inline-flex gap-1 rounded-xl bg-(--d-muted-bg) p-1 text-sm" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => go(t.key)}
              className={cn('whitespace-nowrap rounded-lg px-3.5 py-1.5 font-medium', tab === t.key ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted) hover:text-(--d-ink)')}>
              {t.label}
              {t.key === 'products' && <span className="ml-1.5 text-xs tabular-nums text-(--d-faint)">{b.products.total}</span>}
              {t.key === 'orders' && <span className="ml-1.5 text-xs tabular-nums text-(--d-faint)">{b.sales.totalOrders}</span>}
            </button>
          ))}
        </div>
      </nav>

      {tab === 'overview' && (
        <>
      {/* ── Numbers ── */}
      <section aria-label="At a glance" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Package} label="Products" value={String(b.products.total)}
          hint={[b.products.hidden && `${b.products.hidden} hidden`, b.products.outOfStock && `${b.products.outOfStock} out of stock`].filter(Boolean).join(' · ') || undefined} />
        <Stat icon={ShoppingBag} label="Orders" value={String(b.sales.totalOrders)}
          hint={b.sales.processingOrders ? `${b.sales.processingOrders} to prepare` : b.sales.lastOrderAt ? `Last on ${date(b.sales.lastOrderAt)}` : 'No orders yet'} />
        <Stat icon={Wallet} label="Sales" value={formatNaira(b.sales.totalRevenue ?? 0)} hint={b.sales.completedOrders ? `${b.sales.completedOrders} completed` : undefined} />
        <Stat icon={Sparkles} label="AI credit" value={b.aiCredit == null ? '—' : formatNaira(b.aiCredit)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* ── Setup ── */}
          <section aria-labelledby="setup" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="setup" className="text-base font-semibold text-(--d-ink)">Setup</h2>
              <span className="text-sm tabular-nums text-(--d-muted)">{b.setup.completed} of {b.setup.total} done</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-(--d-muted-bg)" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
              <div className={cn('h-full rounded-full', b.readyToSell ? 'bg-emerald-500' : 'bg-amber-500')} style={{ width: `${percent}%` }} />
            </div>
            <StepList title="Needed to sell" steps={required} />
            <StepList title="Optional" steps={optional} />
          </section>

          {/* ── Products ── */}
          <section aria-labelledby="products" className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="products" className="text-base font-semibold text-(--d-ink)">Products</h2>
              {b.products.total > 0 && (
                <button type="button" onClick={() => go('products')} className="text-sm font-medium text-(--d-accent) hover:underline">
                  View all {b.products.total}
                </button>
              )}
            </div>
            {b.products.total === 0 ? (
              <p className="mt-3 text-sm text-(--d-muted)">No products yet. <Link href={`/admin/products/add?business=${b.id}`} className="font-medium text-(--d-accent) hover:underline">Add some for them</Link>.</p>
            ) : (
              <button type="button" onClick={() => go('products')} className="mt-3 grid w-full grid-cols-3 gap-2 text-left sm:grid-cols-6" aria-label={`View all ${b.products.total} products`}>
                {(preview?.content ?? []).map((p) => (
                  <span key={p.id} className="block">
                    <span className="block aspect-square overflow-hidden rounded-lg bg-(--d-surface-2)">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-(--d-faint)"><Package className="h-5 w-5" /></span>}
                    </span>
                    <span className="mt-1 block truncate text-xs text-(--d-ink-2)">{p.name}</span>
                  </span>
                ))}
              </button>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <Owner b={b} />
          <PaymentsCard b={b} />
          <StoreCard b={b} storeLink={storeLink} />
        </div>
      </div>

        </>
      )}
      {tab === 'products' && <ProductsTab businessId={b.id} storeName={b.name} slug={b.slug} total={b.products.total} />}
      {tab === 'orders' && <OrdersTab businessId={b.id} />}
      {tab === 'payments' && <PaymentsTab businessId={b.id} />}
      {tab === 'team' && <TeamTab businessId={b.id} />}
      {tab === 'events' && <EventsTab businessId={b.id} />}
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/admin/businesses" className="inline-flex items-center gap-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Businesses
    </Link>
  );
}

function Stat({ icon: Icon, label, value, hint }: { icon: typeof Package; label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
      <p className="flex items-center gap-1.5 text-xs font-medium text-(--d-muted)"><Icon className="h-3.5 w-3.5" aria-hidden="true" /> {label}</p>
      <p className="mt-1.5 text-xl font-bold tabular-nums text-(--d-ink)">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-(--d-faint)">{hint}</p>}
    </div>
  );
}

function StepList({ title, steps }: { title: string; steps: AdminBusinessOverview['setup']['steps'] }) {
  if (!steps.length) return null;
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-(--d-muted)">{title}</p>
      <ul className="mt-2 space-y-2">
        {steps.map((s) => (
          <li key={s.key} className="flex items-center gap-2.5 text-sm">
            {s.done
              ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"><Check className="h-3 w-3" aria-hidden="true" /></span>
              : <Circle className={cn('h-5 w-5', s.required ? 'text-amber-500' : 'text-(--d-faint)')} aria-hidden="true" />}
            <span className={cn(s.done ? 'text-(--d-ink-2)' : s.required ? 'font-medium text-(--d-ink)' : 'text-(--d-muted)')}>
              {s.done ? STEP_LABEL[s.key].done : STEP_LABEL[s.key].todo}
            </span>
            <span className="sr-only">{s.done ? '(done)' : '(not done)'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: typeof Package; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
      <h2 className="flex items-center gap-2 text-base font-semibold text-(--d-ink)"><Icon className="h-4 w-4 text-(--d-muted)" aria-hidden="true" /> {title}</h2>
      <div className="mt-3 space-y-2.5 text-sm">{children}</div>
    </section>
  );
}

function Chip({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium',
      ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-(--d-muted-bg) text-(--d-ink-3)')}>
      {children}
    </span>
  );
}

function Owner({ b }: { b: AdminBusinessOverview }) {
  const o = b.owner;
  if (!o) return <Card title="Owner" icon={Users}><p className="text-(--d-muted)">Owner not found.</p></Card>;
  const whatsapp = o.phone ? `https://wa.me/${o.phone.replace(/\D/g, '').replace(/^0/, '234')}` : null;
  return (
    <Card title="Owner" icon={Users}>
      <p className="font-medium text-(--d-ink)">{o.name || 'No name'}</p>
      <a href={`mailto:${o.email}`} className="flex items-center gap-2 text-(--d-accent) hover:underline"><Mail className="h-3.5 w-3.5" aria-hidden="true" /> {o.email}</a>
      {o.phone && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a href={`tel:${o.phone}`} className="flex items-center gap-2 text-(--d-accent) hover:underline"><Phone className="h-3.5 w-3.5" aria-hidden="true" /> {o.phone}</a>
          {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs text-(--d-accent) hover:underline"><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> WhatsApp</a>}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5 pt-1">
        <Chip ok={o.emailVerified}>{o.emailVerified ? 'Email confirmed' : 'Email not confirmed'}</Chip>
        <Chip ok={o.phoneVerified}>{o.phoneVerified ? 'Phone confirmed' : 'Phone not confirmed'}</Chip>
        {o.identityVerified && <Chip ok><ShieldCheck className="mr-0.5 inline h-3 w-3" aria-hidden="true" />ID checked</Chip>}
      </div>
      <p className="text-xs text-(--d-faint)">
        {o.joinedAt ? `Joined ${date(o.joinedAt)}` : ''}{b.teamMembers ? ` · ${b.teamMembers} team member${b.teamMembers === 1 ? '' : 's'}` : ' · No team members'}
      </p>
    </Card>
  );
}

function PaymentsCard({ b }: { b: AdminBusinessOverview }) {
  const p = b.payments;
  return (
    <Card title="Getting paid" icon={Landmark}>
      <p className={cn('font-medium', p.canTakeOrders ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400')}>
        {p.canTakeOrders ? 'Customers can pay this store' : 'Customers can’t pay this store yet'}
      </p>
      <div>
        <p className="text-xs text-(--d-muted)">Bank transfer</p>
        <p className="text-(--d-ink)">
          {p.transferEnabled && p.transferBank
            ? <>{p.transferBank} ••••{p.transferAccountLast4}{p.transferAccountName ? ` · ${p.transferAccountName}` : ''}</>
            : 'Not set up'}
        </p>
      </div>
      <div>
        <p className="text-xs text-(--d-muted)">Payout account (card payments)</p>
        <p className="text-(--d-ink)">{p.payoutAccount ? `${p.payoutBank ?? 'Bank'} ••••${p.payoutAccountLast4 ?? ''}` : 'Not set up'}</p>
      </div>
    </Card>
  );
}

function StoreCard({ b, storeLink }: { b: AdminBusinessOverview; storeLink: string }) {
  const address = [b.pickup.addressLine, b.pickup.city, b.pickup.state].filter(Boolean).join(', ');
  return (
    <Card title="Store" icon={Store}>
      <div>
        <p className="text-xs text-(--d-muted)">Storefront</p>
        <a href={storeLink} target="_blank" rel="noopener noreferrer" className="break-all text-(--d-accent) hover:underline">{storeLink.replace(/^https?:\/\//, '')}</a>
      </div>
      <div>
        <p className="flex items-center gap-1 text-xs text-(--d-muted)"><Globe className="h-3 w-3" aria-hidden="true" /> Own domain</p>
        <p className="text-(--d-ink)">{b.domain ? `${b.domain.hostname}${b.domain.status && b.domain.status !== 'ACTIVE' ? ` (${b.domain.status.toLowerCase().replace(/_/g, ' ')})` : ''}` : 'None'}</p>
      </div>
      <div>
        <p className="flex items-center gap-1 text-xs text-(--d-muted)"><MapPin className="h-3 w-3" aria-hidden="true" /> Pickup address</p>
        <p className="text-(--d-ink)">{address || 'Not set'}{b.pickup.phone ? ` · ${b.pickup.phone}` : ''}</p>
      </div>
    </Card>
  );
}
