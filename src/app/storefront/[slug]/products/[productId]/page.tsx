import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchStoreProduct, serverQueryClient } from '@/lib/server-queries';
import StorefrontProductPage from './client';

interface Props {
  params: Promise<{ slug: string; productId: string }>;
}

/** A product on the store's own site, sent with its name, photos, price and description already in it. */
export default async function Page({ params }: Props) {
  const { slug, productId } = await params;
  const qc = serverQueryClient();
  await prefetchStoreProduct(qc, slug, productId);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <StorefrontProductPage params={params} />
    </HydrationBoundary>
  );
}
