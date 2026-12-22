'use client';

import Link from 'next/link';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import GroupForm from '@/components/features/custom-orders/group-form';
import { asoEbiApi, type SaveGroup } from '@/lib/api/custom-orders';
import { getApiError } from '@/lib/utils';

export default function EditAsoEbiGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const router = useRouter();
  const qc = useQueryClient();
  const { data: g, isLoading } = useQuery({ queryKey: ['aso-ebi', id], queryFn: () => asoEbiApi.one(id) });
  const save = useMutation({
    mutationFn: (body: SaveGroup) => asoEbiApi.update(id, body),
    onSuccess: (n) => {
      qc.setQueryData(['aso-ebi', id], n);
      qc.invalidateQueries({ queryKey: ['aso-ebi'], exact: true });
      toast.success('Group saved.');
      router.push(`/dashboard/custom-orders/aso-ebi/${id}`);
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the group.')),
  });
  if (isLoading || !g) return <Skeleton className="h-96 rounded-2xl" />;
  return (
    <div className="max-w-2xl space-y-5">
      <Link href={`/dashboard/custom-orders/aso-ebi/${id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> {g.label}</Link>
      <PageHeader title="Edit group" subtitle={g.code} />
      <GroupForm group={g} saving={save.isPending} onSave={(body) => save.mutate(body)} />
    </div>
  );
}
