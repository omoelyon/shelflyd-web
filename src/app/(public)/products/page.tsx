import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchCategories, prefetchMarketplaceProducts, serverQueryClient } from '@/lib/server-queries';
import ProductsPage from './client';

interface Props {
  searchParams: Promise<{ category?: string | string[] }>;
}

/** All products on the marketplace (optionally one category), sent with the first page already in it. */
export default async function Page({ searchParams }: Props) {
  const { category } = await searchParams;
  const qc = serverQueryClient();
  await Promise.all([prefetchMarketplaceProducts(qc, typeof category === 'string' ? category : ''), prefetchCategories(qc)]);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <ProductsPage />
    </HydrationBoundary>
  );
}
