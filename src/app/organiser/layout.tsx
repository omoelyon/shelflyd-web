'use client';

import Link from 'next/link';
import { LogOut, Store } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useHydrated } from '@/components/storefront/use-hydrated';
import { useApplyColorMode } from '@/lib/color-mode';
import HelpLink from '@/components/features/guide/help-link';
import TourProvider from '@/components/features/tour/tour-provider';
import { ORGANISER_TOURS } from '@/components/features/tour/organiser-tours';

/**
 * The event organisers' area: a plain frame around their event tools. Organisers don't need a store, so this sits
 * outside the business dashboard (which would send them to register one).
 */
export default function OrganiserLayout({ children }: { children: React.ReactNode }) {
  useApplyColorMode();
  const { user, isAuthenticated, logout } = useAuthStore();
  const signedIn = useHydrated() && isAuthenticated;

  const signOut = async () => {
    await fetch('/api/auth/clear-cookie', { method: 'POST' });
    logout();
    window.location.assign('/');
  };

  return (
    <TourProvider tours={ORGANISER_TOURS}>
    <div className="min-h-dvh bg-(--d-bg) text-(--d-ink)">
      <header className="border-b border-(--d-line) bg-(--d-surface)">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/organiser" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-(--d-strong) text-white"><Store className="h-4 w-4" aria-hidden="true" /></span>
            Shelflyd
            <span className="rounded-full bg-(--d-muted-bg) px-2 py-0.5 text-xs font-medium text-(--d-muted)">Organiser</span>
          </Link>
          {signedIn && (
            <div className="flex items-center gap-3 text-sm">
              <HelpLink />
              <span className="hidden text-(--d-muted) sm:inline">{user?.firstName} {user?.lastName}</span>
              <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-(--d-muted) hover:bg-(--d-muted-bg) hover:text-(--d-ink)">
                <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
    </div>
    </TourProvider>
  );
}
