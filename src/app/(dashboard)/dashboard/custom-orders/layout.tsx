'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyFeatures } from '@/lib/features';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/dashboard/custom-orders', label: 'Job board', exact: true },
  { href: '/dashboard/custom-orders/styles', label: 'Styles' },
  { href: '/dashboard/custom-orders/aso-ebi', label: 'Aso-ebi' },
  { href: '/dashboard/custom-orders/measurements', label: 'Measurements' },
  { href: '/dashboard/custom-orders/settings', label: 'Stages and forms' },
];

/** Custom orders in one place: the job board, customers' measurements, and the store's stages and measurement forms. */
export default function CustomOrdersLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { features, loaded } = useMyFeatures();
  if (!loaded) return <Skeleton className="h-64 rounded-2xl" />;
  if (features.CUSTOM_ORDERS !== true) {
    return (
      <div className="max-w-2xl space-y-4">
        <PageHeader title="Custom orders" subtitle="Take measurements, send orders with a deposit and let customers follow their progress." />
        <p className="rounded-2xl bg-(--d-surface) p-6 text-sm text-(--d-muted) shadow-card-md">
          Custom orders aren&apos;t switched on for your store yet. Contact Shelflyd to join the early access.
        </p>
      </div>
    );
  }
  // The order and measuring screens are full pages of their own: no tabs above them.
  const onTab = TABS.some((t) => (t.exact ? pathname === t.href : pathname === t.href));
  return (
    <div className="space-y-5">
      {onTab && (
        <>
          <PageHeader title="Custom orders" subtitle="Measurements, orders and where each one is up to." />
          <nav aria-label="Custom orders sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-(--d-line) px-1">
            {TABS.map((t) => {
              const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} aria-current={active ? 'page' : undefined}
                  className={cn('-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                    active ? 'border-(--d-accent) text-(--d-ink)' : 'border-transparent text-(--d-muted) hover:text-(--d-ink)')}>
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </>
      )}
      {children}
    </div>
  );
}
