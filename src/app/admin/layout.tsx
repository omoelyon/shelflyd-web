'use client';

import ColorModeToggle from '@/components/layout/color-mode-toggle';
import { useApplyColorMode } from '@/lib/color-mode';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Store, Building2, Package, LayoutDashboard, Users, ShoppingBag, Tag, CreditCard, LogOut, Menu, Loader2, Sparkles, Wand2, ToggleRight, Landmark, Fingerprint, CalendarDays, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';
import TourProvider from '@/components/features/tour/tour-provider';
import { ADMIN_TOURS } from '@/components/features/tour/admin-tours';
import HelpLink from '@/components/features/guide/help-link';

const adminNav = [
  { href: '/admin',             label: 'Overview',   icon: LayoutDashboard },
  { href: '/admin/businesses',  label: 'Businesses', icon: Building2 },
  { href: '/admin/products',    label: 'Products',   icon: Package },
  { href: '/admin/orders',      label: 'Orders',     icon: ShoppingBag },
  { href: '/admin/payments',    label: 'Payments',   icon: CreditCard },
  { href: '/admin/platform-payments', label: 'Platform payments', icon: Landmark },
  { href: '/admin/events',      label: 'Events',     icon: CalendarDays },
  { href: '/admin/identity',    label: 'ID checks',  icon: Fingerprint },
  { href: '/admin/shop-builds', label: 'AI shop builds', icon: Wand2 },
  { href: '/admin/features',    label: 'Features',   icon: ToggleRight },
  { href: '/admin/ai',          label: 'AI assistants', icon: Sparkles },
  { href: '/admin/categories',  label: 'Categories', icon: Tag },
  { href: '/admin/users',       label: 'Users',      icon: Users },
  { href: '/admin/guide',       label: 'Team guide', icon: BookOpen },
];

function AdminSidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <div className="h-full bg-(--d-surface) border-r border-(--d-line) flex flex-col">
      <div className="h-14 flex items-center px-5 border-b border-(--d-line) gap-3 shrink-0">
        <div className="h-7 w-7 rounded-lg bg-(--d-strong) flex items-center justify-center">
          <Store className="h-4.5 w-4.5 text-white" />
        </div>
        <div>
          <span className="font-bold text-(--d-ink) text-[15px] leading-none" style={{ fontFamily: 'var(--font-manrope)' }}>
            Shelflyd
          </span>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-(--d-faint) mt-0.5">Admin</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-3 flex flex-col gap-0.5 overflow-y-auto" aria-label="Admin">
        {adminNav.map(({ href, label, icon: Icon }) => {
          const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              data-tour={href === '/admin' ? 'admin-nav-overview' : `admin-nav-${href.split('/').pop()}`}
              className={`flex items-center gap-3 px-3 h-9 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-(--d-accent-soft) text-(--d-accent) font-semibold'
                  : 'text-(--d-ink-3) font-medium hover:bg-(--d-muted-bg) hover:text-(--d-ink)'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-(--d-line) shrink-0">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 text-xs text-(--d-muted) hover:text-(--d-ink) transition-colors"
        >
          ← Back to Marketplace
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout, isAuthenticated, authChecked, user } = useAuthStore();
  const [navOpen, setNavOpen] = useState(false);
  useApplyColorMode();

  // Close the mobile nav sheet whenever the route changes
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  const isBarePath = pathname === '/admin/login';
  // "not admin yet" and "still finding out" must stay distinct (SHF-05: the dashboard
  // shell used to render for any logged-in user while only its data calls were actually
  // blocked, leaking the existence of the admin interface to non-admins) — authChecked is
  // AuthHydrator's real, server-verified session check, not just local state being ready.
  const isChecking = !isBarePath && !authChecked;
  const isAdmin = !!user?.admin;

  useEffect(() => {
    if (isBarePath || isChecking) return;
    if (!isAuthenticated || !isAdmin) {
      // The staff sign-in, not "/": on admin.shelflyd.com "/" is the admin itself, so that would go round in circles.
      router.replace('/admin/login');
    }
  }, [isBarePath, isChecking, isAuthenticated, isAdmin, router]);

  // Login page renders without the sidebar chrome
  if (isBarePath) {
    return <>{children}</>;
  }

  if (isChecking || !isAuthenticated || !isAdmin) {
    return (
      <div className="flex h-screen items-center justify-center bg-(--d-surface-2)">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const handleLogout = async () => {
    await fetch('/api/auth/clear-cookie', { method: 'POST' });
    logout();
    router.push('/admin/login');
  };

  return (
    <TourProvider tours={ADMIN_TOURS}>
    <div className="min-h-screen flex bg-(--d-bg)">
      {/* Dark navy sidebar — desktop only */}
      <aside className="hidden md:flex md:w-60 shrink-0">
        <AdminSidebarContent pathname={pathname} />
      </aside>

      {/* Mobile off-canvas nav */}
      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent side="left" className="w-72 p-0 border-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Admin navigation</SheetTitle>
          <AdminSidebarContent pathname={pathname} onNavigate={() => setNavOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 bg-(--d-surface) border-b border-(--d-line) flex items-center justify-between px-4 md:px-6 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden text-(--d-ink) shrink-0"
              onClick={() => setNavOpen(true)}
            >
              <Menu className="h-4.5 w-4.5" />
              <span className="sr-only">Open menu</span>
            </Button>
            <h1 className={cn('text-sm font-medium text-(--d-muted) truncate')} style={{ fontFamily: 'var(--font-manrope)' }}>
              Admin Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-1">
          <HelpLink />
          <ColorModeToggle />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-(--d-muted) hover:text-red-600 hover:bg-red-500/10 shrink-0"
          >
            <LogOut className="h-3.5 w-3.5 md:mr-1.5" />
            <span className="hidden md:inline">Sign out</span>
          </Button>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
      </div>
    </div>
    </TourProvider>
  );
}
