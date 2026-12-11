'use client';

import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { businessesApi } from '@/lib/api/businesses';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import BusinessAvatar from '@/components/layout/business-avatar';
import { toast } from 'sonner';
import { getApiError, formatStatus } from '@/lib/utils';
import type { BusinessSetup, BusinessStatus, SetupStepKey } from '@/types';

const statusColors: Record<BusinessStatus, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
  SUSPENDED: 'bg-red-100 text-red-700',
};

/** What a missing step means, worded for staff. Required steps stop a store from selling. */
const MISSING: Record<SetupStepKey, string> = {
  store: 'No store',
  verify: 'Owner not verified',
  identity: 'No ID check',
  product: 'No products',
  payout: 'Customers can’t pay yet',
  pickup: 'No pickup address',
  logo: 'No logo',
};

export default function AdminBusinessesPage() {
  const qc = useQueryClient();

  const { data: businesses, isLoading } = useQuery({
    queryKey: ['admin-businesses'],
    queryFn: businessesApi.adminListAll,
  });
  const { data: setup } = useQuery({
    queryKey: ['admin-businesses', 'setup'],
    queryFn: businessesApi.adminSetup,
  });
  const setupById = new Map((setup ?? []).map((s) => [s.businessId, s]));
  const notReady = setup?.filter((s) => !s.readyToSell).length ?? 0;

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: BusinessStatus }) =>
      businessesApi.adminUpdateStatus(id, { status }),
    onSuccess: () => {
      toast.success('Status updated!');
      qc.invalidateQueries({ queryKey: ['admin-businesses'] });
    },
    onError: (error) => toast.error(getApiError(error, 'Failed to update status.')),
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">Businesses</h1>
        <p className="text-muted-foreground text-sm">
          {businesses?.length ?? 0} total businesses
          {setup && notReady > 0 && (
            <span className="text-amber-700"> · {notReady} can&apos;t sell yet (no way to pay them, or no products)</span>
          )}
        </p>
      </div>

      <div>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : (
            <div className="divide-y divide-(--d-line) overflow-hidden rounded-2xl border border-(--d-line) bg-(--d-surface)">
              {businesses?.map((business) => (
                <div
                  key={business.id}
                  className="relative flex items-center gap-4 px-5 py-4 transition-colors hover:bg-(--d-surface-2)"
                >
                  <BusinessAvatar business={business} size={40} className="rounded-lg shrink-0" />
                  <div className="flex-1 min-w-0">
                    {/* The whole row opens the business; the buttons on the right sit above this link. */}
                    <Link href={`/admin/businesses/${business.id}`} className="block font-medium truncate hover:underline after:absolute after:inset-0 after:content-['']">
                      {business.name}
                    </Link>
                    <p className="text-xs text-muted-foreground truncate">
                      {business.description || 'No description'}
                    </p>
                    <SetupProgress setup={setupById.get(business.id)} />
                  </div>
                  <Badge variant="secondary" className={statusColors[business.status]}>
                    {formatStatus(business.status)}
                  </Badge>
                  <div className="relative z-10 flex items-center gap-2 shrink-0">
                    <Link href={`/admin/products/add?business=${business.id}`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-(--d-accent) hover:bg-(--d-accent-soft)">
                      Add products
                    </Link>
                    {business.status !== 'ACTIVE' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-green-700 border-green-200 hover:bg-green-50"
                        onClick={() => updateStatus.mutate({ id: business.id, status: 'ACTIVE' })}
                        disabled={updateStatus.isPending}
                      >
                        Approve
                      </Button>
                    )}
                    {business.status !== 'SUSPENDED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-700 border-red-200 hover:bg-red-50"
                        onClick={() => updateStatus.mutate({ id: business.id, status: 'SUSPENDED' })}
                        disabled={updateStatus.isPending}
                      >
                        Suspend
                      </Button>
                    )}
                    {business.status === 'SUSPENDED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-yellow-700 border-yellow-200 hover:bg-yellow-50"
                        onClick={() => updateStatus.mutate({ id: business.id, status: 'PENDING' })}
                        disabled={updateStatus.isPending}
                      >
                        Set Pending
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}

/** A store's setup: steps done, and what is missing (required ones in amber, since the store can't sell without them). */
function SetupProgress({ setup }: { setup: BusinessSetup | undefined }) {
  if (!setup) return null;
  const missing = setup.steps.filter((s) => !s.done);
  const percent = Math.round((setup.completed / Math.max(setup.total, 1)) * 100);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
      <div
        className="h-1.5 w-20 overflow-hidden rounded-full bg-(--d-muted-bg)"
        role="progressbar"
        aria-valuenow={setup.completed}
        aria-valuemin={0}
        aria-valuemax={setup.total}
        aria-label="Setup progress"
      >
        <div className={setup.readyToSell ? 'h-full bg-emerald-500' : 'h-full bg-amber-500'} style={{ width: `${percent}%` }} />
      </div>
      <span className="text-[11px] font-medium tabular-nums text-(--d-muted)">
        Setup {setup.completed}/{setup.total}
      </span>
      {missing.length === 0 ? (
        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">Fully set up</span>
      ) : (
        missing.map((s) => (
          <span
            key={s.key}
            className={
              s.required
                ? 'rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800'
                : 'rounded bg-(--d-muted-bg) px-1.5 py-0.5 text-[10px] font-medium text-(--d-muted)'
            }
          >
            {MISSING[s.key]}
          </span>
        ))
      )}
    </div>
  );
}
