'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Loader2 } from 'lucide-react';
import PageHeader from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cardFeesApi, type CardFeePayer, type CardFeeExample } from '@/lib/api/card-fees';
import { formatNaira } from '@/components/features/inventory/format';
import { useMyFeatures } from '@/lib/features';
import { useMyAccess } from '@/hooks/use-my-access';
import { getApiError, cn } from '@/lib/utils';

/** The owner chooses who pays Paystack's fee on card payments: the customer, at checkout, or the store, from its share. */
export default function CardFeesPage() {
  const qc = useQueryClient();
  const { isOwner, access } = useMyAccess();
  const { features } = useMyFeatures();
  const cardsOff = features.ONLINE_PAYMENTS === false;
  const { data, isLoading, isError } = useQuery({ queryKey: ['card-fees'], queryFn: cardFeesApi.get, enabled: !access || isOwner });
  const [choice, setChoice] = useState<CardFeePayer | null>(null);
  const picked = choice ?? data?.paidBy ?? 'CUSTOMER';

  const save = useMutation({
    mutationFn: () => cardFeesApi.set(picked),
    onSuccess: (next) => {
      qc.setQueryData(['card-fees'], next);
      setChoice(null);
      toast.success(next.paidBy === 'BUSINESS' ? 'Saved. You’ll pay the card fee from now on.' : 'Saved. Customers will pay the card fee at checkout.');
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save that.')),
  });

  if (access && !isOwner) {
    return <p className="rounded-2xl bg-(--d-surface) p-6 text-sm text-(--d-muted) shadow-card-md">Only the store’s owner can change this.</p>;
  }

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/dashboard/settings" className="inline-flex items-center gap-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Settings
      </Link>
      <PageHeader title="Card payment fees" subtitle="Paystack charges a small fee on every card payment. Choose who pays it. Shelflyd itself takes nothing from your orders." />

      {cardsOff && (
        <p className="rounded-xl bg-(--d-accent-soft) px-4 py-3 text-sm text-(--d-ink)">
          Card payments aren’t switched on yet, so customers pay you by bank transfer, with no fees at all. Your choice here applies once card payments start.
        </p>
      )}

      {isLoading ? <Skeleton className="h-64 rounded-2xl" /> : isError || !data ? (
        <p className="rounded-2xl bg-(--d-surface) p-6 text-sm text-(--d-muted) shadow-card-md">We couldn’t load this. Try again.</p>
      ) : (
        <>
          <fieldset className="space-y-3">
            <legend className="sr-only">Who pays the card fee</legend>
            <Choice value="CUSTOMER" picked={picked} onPick={setChoice} title="My customers pay it"
              text="The fee is added at checkout on top of your prices. You get your full price."
              example={data.customerPaysFees} price={data.examplePrice} />
            <Choice value="BUSINESS" picked={picked} onPick={setChoice} title="I pay it"
              text="Customers pay exactly the price they see. The fee comes out of what you get."
              example={data.storePaysFees} price={data.examplePrice} />
          </fieldset>
          <p className="text-xs text-(--d-faint)">
            Paystack’s fee is 1.5%, plus ₦100 on payments of ₦2,500 or more, and never more than ₦2,000 per payment. The example uses one {formatNaira(data.examplePrice)} item with no delivery.
          </p>
          <div className="flex justify-end">
            <Button type="button" disabled={picked === data.paidBy || save.isPending} onClick={() => save.mutate()}>
              {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />} Save
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function Choice({ value, picked, onPick, title, text, example, price }: {
  value: CardFeePayer; picked: CardFeePayer; onPick: (v: CardFeePayer) => void;
  title: string; text: string; example: CardFeeExample; price: number;
}) {
  const on = picked === value;
  return (
    <label className={cn('flex cursor-pointer gap-3 rounded-2xl border bg-(--d-surface) p-5 transition-colors',
      on ? 'border-(--d-accent) ring-2 ring-(--d-accent)/20' : 'border-(--d-line) hover:border-(--d-line-strong)')}>
      <input type="radio" name="card-fees" value={value} checked={on} onChange={() => onPick(value)} className="mt-1 h-4 w-4 accent-(--d-strong)" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-(--d-ink)">{title}</span>
        <span className="mt-0.5 block text-sm text-(--d-muted)">{text}</span>
        <span className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-(--d-surface-2) p-3 text-sm">
          <span><span className="block text-xs text-(--d-muted)">Your price</span><span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(price)}</span></span>
          <span><span className="block text-xs text-(--d-muted)">Customer pays</span><span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(example.customerPays)}</span></span>
          <span><span className="block text-xs text-(--d-muted)">You get</span><span className="font-semibold tabular-nums text-(--d-ink)">{formatNaira(example.storeGets)}</span></span>
        </span>
      </span>
    </label>
  );
}
