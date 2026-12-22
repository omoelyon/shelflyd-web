'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CreditCard,
  Users,
  Settings,
  Store,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Wallet,
  Paintbrush,
  Boxes,
  Landmark, Sparkles, ArrowDownToLine, CalendarDays, CalendarCheck, Contact, Scissors } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { transfersApi } from '@/lib/api/transfers';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { useMyAccess } from '@/hooks/use-my-access';
import type { Permission } from '@/types/team';
import { useMyFeatures } from '@/lib/features';
import { useAuthStore } from '@/stores/auth.store';

const navItems: { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; needs?: Permission[]; ownerOnly?: boolean }[] = [
  { href: '/dashboard',           label: 'Overview',  icon: LayoutDashboard, exact: true },
  { href: '/dashboard/products',  label: 'Products',  icon: Package },
  { href: '/dashboard/inventory', label: 'Inventory', icon: Boxes },
  { href: '/dashboard/storefront', label: 'Storefront', icon: Paintbrush, needs: ['STOREFRONT_MANAGE'] as Permission[] },
  { href: '/dashboard/shop-builder', label: 'Build with AI', icon: Sparkles, ownerOnly: true },
  { href: '/dashboard/orders',    label: 'Orders',    icon: ShoppingBag, needs: ['ORDERS_VIEW'] as Permission[] },
  { href: '/dashboard/bookings',  label: 'Bookings',  icon: CalendarCheck, needs: ['BOOKINGS_MANAGE'] as Permission[] },
  { href: '/dashboard/custom-orders', label: 'Custom orders', icon: Scissors, needs: ['CUSTOM_ORDERS_MANAGE'] as Permission[] },
  { href: '/dashboard/clients',   label: 'Clients',   icon: Contact, needs: ['ORDERS_VIEW'] as Permission[] },
  { href: '/dashboard/payments',  label: 'Payments',  icon: CreditCard, needs: ['FINANCE_VIEW'] as Permission[] },
  { href: '/dashboard/transfers', label: 'Transfers', icon: ArrowDownToLine, needs: ['FINANCE_VIEW'] as Permission[] },
  { href: '/dashboard/earnings',  label: 'Earnings',  icon: Wallet, needs: ['FINANCE_VIEW'] as Permission[] },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3, needs: ['FINANCE_VIEW'] as Permission[] },
  { href: '/dashboard/finance',   label: 'Finance',   icon: Landmark, needs: ['FINANCE_VIEW', 'EXPENSES_MANAGE'] as Permission[] },
  { href: '/dashboard/events',    label: 'Events',    icon: CalendarDays, ownerOnly: true },
  { href: '/dashboard/team',      label: 'Team',      icon: Users },
  { href: '/dashboard/settings',  label: 'Settings',  icon: Settings, needs: ['SETTINGS_MANAGE', 'STOREFRONT_MANAGE', 'INVOICING_MANAGE', 'DOMAIN_MANAGE'] as Permission[] },
];

export default function DashboardSidebar() {
  const pathname  = usePathname();
  const { user }  = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);

  // Only what the person's role allows (all of it for the owner; everything while their access is loading).
  const { access, can, isOwner } = useMyAccess();
  const { features } = useMyFeatures();
  const items = navItems.filter(
    (item) =>
      (!item.ownerOnly || !access || isOwner) &&
      (!item.needs || !access || can(...item.needs)) &&
      // Build with AI only when Shelflyd has the shop builder on for this store.
      !(item.href === '/dashboard/shop-builder' && features.SHOP_BUILDER === false) &&
      !(item.href === '/dashboard/transfers' && features.BANK_TRANSFER === false) &&
      // Bookings only for stores Shelflyd has switched them on for (piloted store by store).
      !(item.href === '/dashboard/bookings' && features.SERVICE_BOOKINGS !== true) &&
      !(item.href === '/dashboard/custom-orders' && features.CUSTOM_ORDERS !== true),
  );
  // Transfers waiting for the seller to check their bank: shown as a count on the menu item.
  const showTransfers = items.some((i) => i.href === '/dashboard/transfers');
  const { data: awaitingTransfers = 0 } = useQuery({
    queryKey: ['transfers-count'],
    queryFn: transfersApi.count,
    enabled: showTransfers,
    refetchInterval: 60_000,
  });

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);


  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : '?';

  return (
    <aside
      className={cn(
        'hidden md:flex flex-col bg-(--d-surface) border-r border-(--d-line) transition-[width] duration-300 ease-(--ease-in-out) shrink-0 relative',
        collapsed ? 'w-[60px]' : 'w-[220px]'
      )}
    >

      {/* Logo */}
      <div className={cn(
        'h-16 flex items-center gap-2.5 shrink-0 overflow-hidden relative z-10',
        collapsed ? 'justify-center px-0' : 'px-4',
        'border-b border-(--d-line)'
      )}>
        <div className="h-7 w-7 rounded-lg bg-(--d-strong) flex items-center justify-center shrink-0">
          <Store className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <span
              className="font-extrabold text-(--d-ink) text-[15px] tracking-tight block leading-none"
              style={{ fontFamily: 'var(--font-manrope)' }}
            >
              Shelflyd
            </span>
            <span className="text-[9px] font-semibold text-(--d-faint) uppercase tracking-widest leading-none">
              Dashboard
            </span>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 flex flex-col gap-0.5 overflow-hidden relative z-10">
        {!collapsed && (
          <p className="sr-only">Menu</p>
        )}
        <div className="relative flex flex-col gap-0.5">
          {items.map(({ href, label, icon: Icon, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                data-tour={href === '/dashboard' ? 'nav-overview' : `nav-${href.split('/').pop()}`}
                title={collapsed ? label : undefined}
                className={cn(
                  'group/nav relative z-10 flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-[color,background-color,transform] duration-200 ease-(--ease-out) active:scale-[0.98]',
                  collapsed ? 'mx-auto w-9 justify-center' : 'px-3',
                  active ? 'bg-(--d-accent-soft) text-(--d-accent) font-semibold' : 'text-(--d-ink-3) hover:bg-(--d-muted-bg) hover:text-(--d-ink)'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{label}</span>}
                {href === '/dashboard/transfers' && awaitingTransfers > 0 && (
                  <span className={cn('rounded-full bg-amber-100 px-1.5 text-[10px] font-bold leading-4 text-amber-800',
                    collapsed ? 'absolute -right-1 -top-1' : 'ml-auto')} aria-label={`${awaitingTransfers} to confirm`}>
                    {awaitingTransfers}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* User footer */}
      {!collapsed && (
        <div className="px-3 pb-3 relative z-10 border-t border-(--d-line) pt-3">
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg cursor-default">
            <div className="h-7 w-7 rounded-full bg-(--d-accent-soft) text-(--d-accent) text-[11px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-(--d-ink) truncate leading-none">
                {user ? `${user.firstName} ${user.lastName}` : 'Loading…'}
              </p>
              <p className="text-[10px] text-(--d-faint) leading-none mt-0.5 truncate">
                {user?.email ?? ''}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Collapse toggle */}
      <div className={cn(
        'p-2 border-t border-(--d-line) shrink-0 relative z-10',
        collapsed && 'flex justify-center'
      )}>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-(--d-faint) hover:text-(--d-ink) hover:bg-(--d-muted-bg) rounded-lg"
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>
    </aside>
  );
}
