'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Landmark } from 'lucide-react';
import { transfersApi } from '@/lib/api/transfers';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';

/**
 * While shoppers can only pay by bank transfer (online payments off), a store without bank details
 * can't take orders at all. Tells the owner, until they've added them.
 */
export default function BankDetailsBanner() {
  const { isOwner } = useMyAccess();
  const { features } = useMyFeatures();
  const needed = isOwner && features.ONLINE_PAYMENTS === false && features.BANK_TRANSFER !== false;
  const { data } = useQuery({ queryKey: ['bank-transfer'], queryFn: transfersApi.settings, enabled: needed });
  if (!needed || !data || data.enabled) return null;
  return (
    <Link href="/dashboard/settings/bank-transfer"
      className="flex items-center gap-3 rounded-2xl border border-[#c7d7f5] bg-(--d-accent-soft) px-4 py-3 text-sm text-(--d-ink) hover:bg-(--d-accent-soft-2)">
      <Landmark className="h-4 w-4 shrink-0 text-(--d-accent)" aria-hidden="true" />
      <span className="flex-1">
        <span className="font-semibold">Add your bank details to start taking orders.</span> Customers pay you directly by transfer
        and upload the receipt; you confirm each one.
      </span>
      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}
