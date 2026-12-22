'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import StyleForm from '@/components/features/custom-orders/style-form';
import { stylesApi } from '@/lib/api/custom-orders';
import { getApiError } from '@/lib/utils';

export default function NewStylePage() {
  const router = useRouter();
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: stylesApi.create,
    onSuccess: (s) => {
      qc.invalidateQueries({ queryKey: ['custom-styles'] });
      toast.success(s.listed ? `${s.name} is on your store.` : `${s.name} saved.`);
      router.push('/dashboard/custom-orders/styles');
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add the style.')),
  });
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders/styles" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Styles</Link>
      <PageHeader title="Add a style" subtitle="Customers order it from your store and have it sewn to their size." />
      <StyleForm saving={create.isPending} onSave={(body) => create.mutate(body)} />
    </div>
  );
}
