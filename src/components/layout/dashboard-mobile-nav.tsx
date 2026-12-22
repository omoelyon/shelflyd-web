'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarCheck,
  LayoutDashboard,
  Scissors,
  Package,
  Boxes,
  ShoppingBag,
  BarChart3,
  Paintbrush,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';
import type { Permission } from '@/types/team';

const navItems: { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; needs?: Permission[] }[] = [
  { href: '/dashboard',           label: 'Home',     icon: LayoutDashboard, exact: true },
  { href: '/dashboard/products',  label: 'Products', icon: Package },
  { href: '/dashboard/inventory', label: 'Stock',    icon: Boxes },
  { href: '/dashboard/orders',    label: 'Orders',   icon: ShoppingBag, needs: ['ORDERS_VIEW'] as Permission[] },
  { href: '/dashboard/bookings',  label: 'Bookings', icon: CalendarCheck, needs: ['BOOKINGS_MANAGE'] as Permission[] },
  { href: '/dashboard/custom-orders', label: 'Jobs', icon: Scissors, needs: ['CUSTOM_ORDERS_MANAGE'] as Permission[] },
  { href: '/dashboard/analytics', label: 'Insights', icon: BarChart3, needs: ['FINANCE_VIEW'] as Permission[] },
  // Finance has no tab here (it is linked from Insights); short labels so seven items still fit on a 360px screen; the page itself is titled "Storefront".
  { href: '/dashboard/storefront', label: 'Store',    icon: Paintbrush, needs: ['STOREFRONT_MANAGE'] as Permission[] },
  { href: '/dashboard/settings',  label: 'Settings', icon: Settings, needs: ['SETTINGS_MANAGE', 'STOREFRONT_MANAGE', 'INVOICING_MANAGE', 'DOMAIN_MANAGE'] as Permission[] },
];

export default function DashboardMobileNav() {
  const pathname = usePathname();

  const { access, can } = useMyAccess();
  const { features } = useMyFeatures();
  const allowed = navItems.filter((item) => (!item.needs || !access || can(...item.needs))
    && !(item.href === '/dashboard/bookings' && features.SERVICE_BOOKINGS !== true)
    && !(item.href === '/dashboard/custom-orders' && features.CUSTOM_ORDERS !== true));
  // Nine tabs don't fit a small phone: with both bookings and custom orders on, Stock gives way (it stays in the menu).
  const items = allowed.length > 8 ? allowed.filter((i) => i.href !== '/dashboard/inventory') : allowed;

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);
  const activeIndex = items.findIndex((item) => isActive(item.href, item.exact));

  return (
    <nav aria-label="Dashboard" className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-0">
      <div
        className="glass rounded-2xl shadow-[0_-4px_24px_rgba(9,20,38,0.10)] border border-[rgba(9,20,38,0.06)] relative grid px-1 py-2"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {/* The dark pill glides to the active tab (it is exactly one column wide). */}
        {activeIndex >= 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-2 left-1 rounded-xl bg-(--d-strong) shadow-sm transition-transform duration-300 ease-(--ease-out)"
            style={{ width: `calc((100% - 0.5rem) / ${items.length})`, transform: `translateX(${activeIndex * 100}%)` }}
          />
        )}
        {items.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              data-tour={href === '/dashboard' ? 'nav-overview' : `nav-${href.split('/').pop()}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative z-10 flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 rounded-xl transition-colors duration-300 ease-(--ease-out) active:scale-95',
                active ? 'text-white' : 'text-(--d-muted) hover:text-(--d-ink)'
              )}
            >
              <Icon className={cn('h-5 w-5 transition-transform duration-300 ease-(--ease-spring)', active && '-translate-y-0.5 scale-110')} />
              {/* Eight tabs (with Bookings) leave about 44px each on a small phone: a touch smaller so labels fit. */}
              <span className={cn('max-w-full truncate font-semibold leading-none mt-0.5', items.length > 7 ? 'text-[9px] tracking-tight' : 'text-[10px] tracking-normal')}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
