'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { usersApi } from '@/lib/api/users';
import { useAuthStore } from '@/stores/auth.store';
import { mergeGuestCartIntoServer } from '@/lib/guest-cart-merge';
import { safeReturnPath } from '@/lib/auth-redirect';

export default function HandoffPage() {
  return (
    <Suspense>
      <Handoff />
    </Suspense>
  );
}

/** Back on the store's own domain after signing in on Shelflyd: finish signing in here, then return to the page. */
function Handoff() {
  const searchParams = useSearchParams();
  const { setUser } = useAuthStore();
  const [failed, setFailed] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const back = safeReturnPath(searchParams.get('from')) ?? '/';
    (async () => {
      const res = await fetch('/api/auth/handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: searchParams.get('code') }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setFailed(body.message ?? 'This sign-in link has expired. Please sign in again.');
        return;
      }
      setUser(await usersApi.me());
      await mergeGuestCartIntoServer();
      window.location.replace(back);
    })().catch(() => setFailed('We couldn’t finish signing you in. Please try again.'));
  }, [searchParams, setUser]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-sm text-center">
        {failed ? (
          <>
            <p className="text-sm text-foreground">{failed}</p>
            <a href="/auth/login" className="mt-4 inline-block text-sm font-semibold underline">Sign in again</a>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        )}
      </div>
    </main>
  );
}
