'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import DashboardSidebar from '@/components/layout/dashboard-sidebar';
import DashboardMobileNav from '@/components/layout/dashboard-mobile-nav';
import DashboardHeader from '@/components/layout/dashboard-header';
import SiteNotice from '@/components/layout/site-notice';
import BankDetailsBanner from '@/components/features/transfers/bank-details-banner';
import { useMyBusiness } from '@/hooks/use-my-business';
import { Loader2 } from 'lucide-react';
import { useApplyColorMode } from '@/lib/color-mode';
import { safeReturnPath } from '@/lib/auth-redirect';
import TourProvider from '@/components/features/tour/tour-provider';
import { SELLER_TOURS } from '@/components/features/tour/seller-tours';

const REGISTER_PATH = '/dashboard/register-business';
const BARE_PATHS = ['/dashboard/login', REGISTER_PATH];
/** Long forms with their own sticky Cancel / Save bar: on phones the tab bar is hidden there so the two never stack. */
const FOCUS_PATHS = ['/dashboard/products/new'];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hasBusiness, noBusiness, signedOut, failed, retry, isChecking } = useMyBusiness();
  useApplyColorMode();

  const isBarePath = BARE_PATHS.includes(pathname);
  const isFocusPath = FOCUS_PATHS.includes(pathname);

  useEffect(() => {
    if (pathname === '/dashboard/login' || isChecking) return;
    // Signed out (or the sign-in ended): log in again and come back, even from the register page.
    if (signedOut) {
      // Never come back to the register page itself: after signing in, the dashboard decides where to go.
      const back = pathname === REGISTER_PATH ? '/dashboard' : pathname;
      router.replace(`/dashboard/login?from=${encodeURIComponent(back)}`);
      return;
    }
    // Already has a store: the register form is never the right page.
    if (pathname === REGISTER_PATH && hasBusiness) {
      const next = safeReturnPath(new URLSearchParams(window.location.search).get('next'));
      router.replace(next && next.startsWith('/dashboard/') ? next : '/dashboard');
      return;
    }
    // No store yet: register one first, then carry on to the page they asked for (e.g. an event application).
    if (!isBarePath && noBusiness) {
      router.replace(pathname === '/dashboard' ? REGISTER_PATH : `${REGISTER_PATH}?next=${encodeURIComponent(pathname)}`);
    }
  }, [pathname, isBarePath, isChecking, signedOut, hasBusiness, noBusiness, router]);

  if (failed && !hasBusiness && pathname !== '/dashboard/login') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-(--d-bg) px-6 text-center">
        <p className="text-sm text-(--d-ink)">We couldn&apos;t load your store just now.</p>
        <button type="button" onClick={() => retry()} className="rounded-lg bg-(--d-strong) px-4 py-2 text-sm font-medium text-white">
          Try again
        </button>
      </div>
    );
  }

  // The register form only for someone the server says has no store; a spinner while that's checked or while
  // someone with a store is sent on to their dashboard.
  if (pathname === REGISTER_PATH && !noBusiness && !signedOut) {
    return (
      <div className="flex h-screen items-center justify-center bg-(--d-bg)">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isBarePath) {
    return <>{children}</>;
  }

  // This is the business dashboard — a buyer with no business of their own
  // never sees this chrome, only their own /account area.
  if (isChecking || !hasBusiness) {
    return (
      <div className="flex h-screen items-center justify-center bg-(--d-bg)">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <TourProvider tours={SELLER_TOURS}>
    <div className="flex h-dvh overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <SiteNotice />
        <BankDetailsBanner />
        <DashboardHeader />
        <main className={`flex-1 overflow-y-auto bg-(--d-bg) md:pb-0 ${isFocusPath ? 'pb-0' : 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]'}`}>
          <div className="dash-page max-w-7xl mx-auto p-4 md:p-6">{children}</div>
        </main>
      </div>
      {!isFocusPath && <DashboardMobileNav />}
    </div>
    </TourProvider>
  );
}
