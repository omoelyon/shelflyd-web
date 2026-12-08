'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Landmark } from 'lucide-react';
import { businessesApi } from '@/lib/api/businesses';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';

/**
 * Across the top of every dashboard page while customers can't pay the store: no bank details for transfers (while
 * online payments are off), or no payout account (once they're on). Uses the same "can be paid" check as the setup
 * checklist and the marketplace, so it goes away as soon as the store can take orders. Not dismissible: until it's
 * done, nobody can buy. Staff see it too, with a note to ask the owner, since only the owner can add the details.
 */
export default function BankDetailsBanner() {
  const pathname = usePathname();
  const { isOwner } = useMyAccess();
  const { features } = useMyFeatures();
  const transferOnly = features.ONLINE_PAYMENTS === false && features.BANK_TRANSFER !== false;
  const href = transferOnly ? '/dashboard/settings/bank-transfer' : '/dashboard/settings/payout';
  const { data } = useQuery({ queryKey: ['setup-status'], queryFn: businessesApi.getSetupStatus, retry: false, staleTime: 60_000 });
  const payout = data?.steps.find((s) => s.key === 'payout');
  // Not on the page where they add them: the form is right there.
  if (!payout || payout.done || pathname === href) return null;

  const title = transferOnly ? 'Add your bank details so customers can buy from you.' : 'Add a payout account so customers can buy from you.';
  const text = transferOnly
    ? 'Until then your store can’t take orders. Customers pay you directly by transfer and you confirm each one.'
    : 'Until then your store can’t take orders.';

  const body = (
    <>
      <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{title}</span>{' '}
        <span className="opacity-90">{isOwner ? text : 'Only the store owner can add them. Ask them to do it from Settings.'}</span>
      </span>
      {isOwner && (
        <span className="hidden shrink-0 items-center gap-1 font-semibold sm:inline-flex">
          {transferOnly ? 'Add bank details' : 'Add payout account'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
      {isOwner && <ArrowRight className="h-4 w-4 shrink-0 sm:hidden" aria-hidden="true" />}
    </>
  );

  const className = 'flex items-center gap-3 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 dark:bg-amber-500/15 dark:text-amber-100';
  return isOwner ? (
    <Link href={href} role="status" className={`${className} hover:bg-amber-100 dark:hover:bg-amber-500/20`}>{body}</Link>
  ) : (
    <div role="status" className={className}>{body}</div>
  );
}
