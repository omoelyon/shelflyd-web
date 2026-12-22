'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import GroupForm from '@/components/features/custom-orders/group-form';
import { asoEbiApi } from '@/lib/api/custom-orders';
import { getApiError } from '@/lib/utils';

export default function NewAsoEbiGroupPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: asoEbiApi.create,
    onSuccess: (g) => {
      qc.invalidateQueries({ queryKey: ['aso-ebi'] });
      toast.success('Group created. Share the link with the guests.');
      router.push(`/dashboard/custom-orders/aso-ebi/${g.id}`);
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t create the group.')),
  });
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders/aso-ebi" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Aso-ebi</Link>
      <PageHeader title="New aso-ebi group" subtitle="One style for the whole party. Each guest joins from your link and pays for their own outfit." />
      <GroupForm saving={create.isPending} onSave={(body) => create.mutate(body)} />
    </div>
  );
}
