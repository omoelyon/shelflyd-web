'use client';

import { useAuthStore } from '@/stores/auth.store';
import { Button } from '@/components/ui/button';
import { LogOut, Bell, Search } from 'lucide-react';
import ColorModeToggle from './color-mode-toggle';
import SellerAssistant from '@/components/features/assistant/seller-assistant';
import HelpLink from '@/components/features/guide/help-link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useMyAccess } from '@/hooks/use-my-access';
import { businessesApi } from '@/lib/api/businesses';

const pageTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/products': 'Products',
  '/dashboard/orders': 'Orders',
  '/dashboard/storefront': 'Storefront',
  '/dashboard/shop-builder': 'Build with AI',
  '/dashboard/payments': 'Payments',
  '/dashboard/transfers': 'Bank Transfers',
  '/dashboard/verify': 'Verify your account',
  '/dashboard/pay/': 'Pay Shelflyd',
  '/dashboard/settings/bank-transfer': 'Bank Transfer',
  '/dashboard/settings/pickup': 'Pickup Stations',
  '/dashboard/earnings': 'Earnings',
  '/dashboard/analytics': 'Analytics',
  '/dashboard/team': 'Team',
  '/dashboard/settings': 'Settings',
  '/dashboard/settings/delivery': 'Delivery Locations',
  '/dashboard/settings/payout': 'Payout Account',
  '/dashboard/settings/subscription': 'Subscription',
  '/dashboard/settings/invoicing': 'Invoicing & Tax',
  '/dashboard/settings/ai': 'AI Assistant & Credit',
  '/dashboard/settings/domain': 'Custom Domain',
  '/dashboard/register-business': 'Register Business',
  '/dashboard/products/new': 'Add Product',
  '/dashboard/inventory': 'Inventory',
  '/dashboard/finance': 'Finance',
  '/dashboard/orders/': 'Order Details',
};

/** The title for a path: an exact match, else the closest section it sits in (so /dashboard/orders/65 reads "Order Details"). */
function titleFor(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const section = Object.keys(pageTitles)
    .filter((path) => path !== '/dashboard' && pathname.startsWith(path.endsWith('/') ? path : `${path}/`))
    .sort((a, b) => b.length - a.length)[0];
  return section ? pageTitles[section] : 'Dashboard';
}

export default function DashboardHeader() {
  const { user, logout } = useAuthStore();
  const pathname = usePathname();

  const { data: business } = useQuery({
    queryKey: ['my-business'],
    queryFn: businessesApi.getProfile,
    retry: false,
    staleTime: 60_000,
    // A new seller has no business yet (404) while on the register page: expected, not an error to show them.
    meta: { silentError: true },
  });

  const handleLogout = async () => {
    await fetch('/api/auth/clear-cookie', { method: 'POST' });
    logout();
    // Full page load so nothing from this account stays in memory for the next one.
    window.location.assign('/');
  };

  const pageTitle = titleFor(pathname);
  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase()
    : '?';
  const { access } = useMyAccess();
  // The person's role on this business: Owner, or the role the business gave them (e.g. Cashier).
  const roleLabel = access ? access.roleName : business?.ownerId === user?.id ? 'Owner' : 'Team member';

  return (
    <header className="sticky top-0 z-40 h-14 bg-(--d-surface) border-b border-(--d-line) flex items-center justify-between px-4 md:px-6 shrink-0">
      {/* Left — page title */}
      <h1
        className="font-medium text-(--d-muted) text-sm"
        style={{ fontFamily: 'var(--font-manrope)' }}
      >
        {pageTitle}
      </h1>

      {/* Right — actions */}
      <div className="flex items-center gap-1.5">
        <SellerAssistant />
        <HelpLink />
        {/* Search (decorative — real search lives on pages) */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-(--d-muted) hover:text-(--d-ink) hover:bg-(--d-strong)/8 rounded-lg"
        >
          <Search className="h-4 w-4" />
        </Button>

        {/* Notifications */}
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-(--d-muted) hover:text-(--d-ink) hover:bg-(--d-strong)/8 rounded-lg"
        >
          <Bell className="h-4 w-4" />
        </Button>

        <ColorModeToggle />

        {/* Divider */}
        <div className="h-5 w-px bg-(--d-line-strong) mx-1" />

        {/* User chip */}
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-(--d-strong) text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-(--d-ink) leading-none">
              {user ? `${user.firstName} ${user.lastName}` : 'Loading…'}
            </p>
            <p className="text-[10px] text-(--d-muted) leading-none mt-0.5 uppercase tracking-widest">
              {roleLabel}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleLogout}
          className="h-8 w-8 text-(--d-muted) hover:text-red-600 hover:bg-red-50 rounded-lg ml-0.5"
          title="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
        </Button>
      </div>
    </header>
  );
}
