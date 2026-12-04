import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchMarketplaceStore, serverQueryClient } from '@/lib/server-queries';
import BusinessStorefrontPage from './client';

interface Props {
  params: Promise<{ uuid: string }>;
}

/** A business's page on the marketplace, sent with its details and first products already in it. */
export default async function Page({ params }: Props) {
  const { uuid } = await params;
  const qc = serverQueryClient();
  await prefetchMarketplaceStore(qc, uuid);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <BusinessStorefrontPage params={params} />
    </HydrationBoundary>
  );
}
