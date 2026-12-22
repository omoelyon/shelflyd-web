'use client';

import Link from 'next/link';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import StyleForm from '@/components/features/custom-orders/style-form';
import { secondaryBtn } from '@/components/features/custom-orders/ui';
import { stylesApi, type SaveStyle } from '@/lib/api/custom-orders';
import { getApiError } from '@/lib/utils';

export default function EditStylePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const router = useRouter();
  const qc = useQueryClient();
  const { data: styles, isLoading } = useQuery({ queryKey: ['custom-styles'], queryFn: stylesApi.mine });
  const style = styles?.find((s) => s.id === id);
  const save = useMutation({
    mutationFn: (body: SaveStyle) => stylesApi.update(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['custom-styles'] }); toast.success('Style saved.'); router.push('/dashboard/custom-orders/styles'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the style.')),
  });
  const remove = useMutation({
    mutationFn: () => stylesApi.remove(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['custom-styles'] }); toast.success('Style removed from your store.'); router.push('/dashboard/custom-orders/styles'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t remove the style.')),
  });
  if (isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (!style) return <p className="rounded-2xl bg-(--d-surface) p-6 text-sm shadow-card-md">We couldn&apos;t find that style.</p>;
  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders/styles" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Styles</Link>
      <PageHeader title={style.name} subtitle="Orders already placed keep their price and details." />
      <StyleForm style={style} saving={save.isPending} onSave={(body) => save.mutate(body)}
        extra={<button type="button" className={secondaryBtn} disabled={remove.isPending}
          onClick={() => { if (window.confirm(`Remove ${style.name} from your store? Orders already placed aren't affected.`)) remove.mutate(); }}>
          <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
        </button>} />
    </div>
  );
}
