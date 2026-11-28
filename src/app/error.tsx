'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';

/**
 * The page's own code didn't download (a dropped connection, or a new version deployed while the tab was open). The
 * browser remembers the failed download, so "Try again" can't fix it; only reloading the page can.
 */
function isLoadFailure(error: Error): boolean {
  return /ChunkLoadError|Loading (CSS )?chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
    `${error.name} ${error.message}`,
  );
}

const RELOADED_KEY = 'sf-reloaded-after-load-failure';

/** When a page crashes: say so plainly, offer to try again (most failures are a dropped connection), and a way home. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const loadFailure = isLoadFailure(error);

  useEffect(() => {
    console.error(error);
    if (!loadFailure) return;
    // Reload once by itself; if it fails again within a minute, stay here so it can't loop.
    try {
      const last = Number(window.sessionStorage.getItem(RELOADED_KEY) ?? 0);
      if (Date.now() - last < 60_000) return;
      window.sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
    } catch {
      return; // storage blocked: leave it to the Try again button
    }
    window.location.reload();
  }, [error, loadFailure]);

  const tryAgain = () => (loadFailure ? window.location.reload() : reset());

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f8f9ff] px-4">
      <div className="sf-rise w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-card-md">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fef2f2]">
          <TriangleAlert className="h-7 w-7 text-[#dc2626]" aria-hidden="true" />
        </span>
        <h1 className="font-heading text-2xl font-bold text-[#091426]">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#64748b]">
          This page didn’t load properly. It’s often a weak connection: try again, and if it keeps happening, come back in a little while.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button type="button" onClick={tryAgain}className="bg-[#091426] text-white hover:bg-[#091426]/90">
            <RefreshCw />
            Try again
          </Button>
          <Link href="/" className={buttonVariants({ variant: 'outline' })}>
            Go home
          </Link>
        </div>
        {error.digest && <p className="mt-4 text-[11px] text-[#94a3b8]">Reference: {error.digest}</p>}
      </div>
    </main>
  );
}
