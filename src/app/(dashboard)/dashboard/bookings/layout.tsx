'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyFeatures } from '@/lib/features';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/dashboard/bookings', label: 'Calendar', exact: true },
  { href: '/dashboard/bookings/services', label: 'Services' },
  { href: '/dashboard/bookings/team', label: 'Team' },
  { href: '/dashboard/bookings/settings', label: 'Hours and rules' },
];

/** Everything about bookings in one place: the calendar, services, the people who do them, and the store's rules. */
export default function BookingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { features, loaded } = useMyFeatures();
  if (!loaded) return <Skeleton className="h-64 rounded-2xl" />;
  if (features.SERVICE_BOOKINGS !== true) {
    return (
      <div className="max-w-2xl space-y-4">
        <PageHeader title="Bookings" subtitle="Let customers book and pay for your services online." />
        <p className="rounded-2xl bg-(--d-surface) p-6 text-sm text-(--d-muted) shadow-card-md">
          Bookings aren&apos;t switched on for your store yet. Contact Shelflyd to join the early access.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <PageHeader title="Bookings" subtitle="Your services, the times customers can book, and your appointments." />
      <nav aria-label="Bookings sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-(--d-line) px-1">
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
      {children}
    </div>
  );
}
