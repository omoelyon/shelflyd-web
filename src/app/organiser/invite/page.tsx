'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarCheck } from 'lucide-react';
import { eventsApi } from '@/lib/api/events';
import { useAuthStore } from '@/stores/auth.store';
import { useHydrated } from '@/components/storefront/use-hydrated';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn, getApiError } from '@/lib/utils';

export default function OrganiserInvitePage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-64 max-w-md rounded-2xl" />}>
      <Invite />
    </Suspense>
  );
}

/** The link in an organiser invite: who invited them to what, then sign in (or create an account) and accept. */
function Invite() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const { user, isAuthenticated } = useAuthStore();
  const signedIn = useHydrated() && isAuthenticated;
  const { data, isLoading, error } = useQuery({ queryKey: ['event-invite', token], queryFn: () => eventsApi.invitePreview(token), enabled: !!token, retry: false });
  const accept = useMutation({
    mutationFn: () => eventsApi.acceptInvite(token),
    onSuccess: (event) => {
      toast.success(`You're now an organiser of ${event.name}.`);
      router.replace(`/organiser/${event.slug}`);
    },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t accept the invite. Try again.')),
  });

  if (isLoading) return <Skeleton className="mx-auto h-64 max-w-md rounded-2xl" />;
  if (!token || !data) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-lg font-semibold">This invite link isn&apos;t valid</h1>
        <p className="mt-1 text-sm text-(--d-muted)">{getApiError(error, 'Ask for a new invite.')}</p>
      </div>
    );
  }

  const back = `/organiser/invite?token=${encodeURIComponent(token)}`;
  const wrongAccount = signedIn && user?.email && user.email.toLowerCase() !== data.email.toLowerCase();

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-(--d-surface) p-6 text-center shadow-card-md sm:p-8">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-(--d-accent-soft) text-(--d-accent)"><CalendarCheck className="h-6 w-6" aria-hidden="true" /></span>
      <h1 className="mt-4 text-xl font-semibold text-balance">Organise {data.eventName}</h1>
      <p className="mt-2 text-sm text-(--d-muted)">
        {data.inviter ? `${data.inviter} invited you` : 'You’re invited'} to organise {data.eventName} on Shelflyd: set its days, approve the businesses that sell there, and share the market with attendees.
      </p>

      {data.status === 'EXPIRED' ? (
        <p className="mt-6 rounded-xl bg-(--d-muted-bg) px-4 py-3 text-sm">This invite has expired. Ask for a new one.</p>
      ) : data.status !== 'PENDING' ? (
        <div className="mt-6 space-y-3">
          <p className="rounded-xl bg-(--d-muted-bg) px-4 py-3 text-sm">This invite has already been used or was cancelled.</p>
          <Link href="/organiser" className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}>Go to your events</Link>
        </div>
      ) : !signedIn ? (
        <div className="mt-6 space-y-3">
          <p className="text-sm text-(--d-muted)">The invite is for <span className="font-medium text-(--d-ink)">{data.email}</span>.</p>
          {data.hasAccount ? (
            <Link href={`/auth/login?from=${encodeURIComponent(back)}`} className={cn(buttonVariants(), 'w-full')}>Sign in to accept</Link>
          ) : (
            <>
              <Link href={`/auth/register?email=${encodeURIComponent(data.email)}&from=${encodeURIComponent(back)}`} className={cn(buttonVariants(), 'w-full')}>
                Create my account
              </Link>
              <p className="text-xs text-(--d-faint)">You don&apos;t need a store to organise an event.</p>
            </>
          )}
        </div>
      ) : wrongAccount ? (
        <p className="mt-6 rounded-xl bg-(--d-muted-bg) px-4 py-3 text-sm">
          You&apos;re signed in as {user?.email}, but this invite is for {data.email}. Sign out, then open the link again.
        </p>
      ) : (
        <Button className="mt-6 w-full" disabled={accept.isPending} onClick={() => accept.mutate()}>
          {accept.isPending ? 'Accepting…' : `Accept and open ${data.eventName}`}
        </Button>
      )}
    </div>
  );
}
