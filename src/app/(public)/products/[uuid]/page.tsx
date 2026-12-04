import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchMarketplaceProduct, serverQueryClient } from '@/lib/server-queries';
import ProductDetailPage from './client';

interface Props {
  params: Promise<{ uuid: string }>;
}

/** A product on the marketplace, sent with its details already in it. */
export default async function Page({ params }: Props) {
  const { uuid } = await params;
  const qc = serverQueryClient();
  await prefetchMarketplaceProduct(qc, uuid);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <ProductDetailPage params={params} />
    </HydrationBoundary>
  );
}
