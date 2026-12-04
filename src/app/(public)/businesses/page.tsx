import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchBusinesses, serverQueryClient } from '@/lib/server-queries';
import BusinessesPage from './client';

/** Every business on the marketplace, sent with the list already in it. */
export default async function Page() {
  const qc = serverQueryClient();
  await prefetchBusinesses(qc);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <BusinessesPage />
    </HydrationBoundary>
  );
}
