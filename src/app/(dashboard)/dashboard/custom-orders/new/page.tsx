'use client';

import Link from 'next/link';
import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import OrderForm from '@/components/features/custom-orders/order-form';
import { customOrdersApi } from '@/lib/api/custom-orders';
import { getApiError } from '@/lib/utils';

export default function NewCustomOrderPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <NewOrder />
    </Suspense>
  );
}

function NewOrder() {
  const router = useRouter();
  const qc = useQueryClient();
  const personId = Number(useSearchParams().get('person')) || null;
  const create = useMutation({
    mutationFn: customOrdersApi.create,
    onSuccess: (o) => {
      qc.invalidateQueries({ queryKey: ['custom-orders'] });
      toast.success(`Order ${o.code} created.`);
      router.push(`/dashboard/custom-orders/${o.id}?new=1`);
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t create the order.')),
  });
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Job board</Link>
      <PageHeader title="New custom order" subtitle="The customer gets a link to accept it, pay the deposit by transfer and follow it." />
      <OrderForm personId={personId} saving={create.isPending} onSave={(body) => create.mutate(body)} />
    </div>
  );
}
