'use client';

import { Suspense, use } from 'react';
import { useSearchParams } from 'next/navigation';
import TransferPayment from '@/components/features/checkout/transfer-payment';

function Content({ slug }: { slug: string }) {
  const reference = useSearchParams().get('reference') ?? '';
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="mb-5 text-2xl font-bold">Pay by bank transfer</h1>
      <TransferPayment reference={reference} storeHome={`/storefront/${slug}`} />
    </div>
  );
}

export default function StorefrontTransferPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return (
    <Suspense>
      <Content slug={slug} />
    </Suspense>
  );
}
