'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Landmark } from 'lucide-react';
import { transfersApi } from '@/lib/api/transfers';
import { useMyAccess } from '@/hooks/use-my-access';
import { useMyFeatures } from '@/lib/features';

/** "N bank transfers to confirm": shown on the dashboard so a waiting shopper isn't missed (also on phones). */
export default function TransfersBanner() {
  const { access, can } = useMyAccess();
  const { features } = useMyFeatures();
  const allowed = (!access || can('FINANCE_VIEW')) && features.BANK_TRANSFER !== false;
  const { data: count = 0 } = useQuery({
    queryKey: ['transfers-count'],
    queryFn: transfersApi.count,
    enabled: allowed,
    refetchInterval: 60_000,
  });
  if (!allowed || count === 0) return null;
  return (
    <Link href="/dashboard/transfers"
      className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100">
      <Landmark className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">
        <span className="font-semibold">{count} bank transfer{count === 1 ? '' : 's'} to confirm.</span> Check your bank, then confirm to create the order.
      </span>
      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  );
}
