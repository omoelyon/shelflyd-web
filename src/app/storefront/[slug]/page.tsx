import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchStorePage, serverQueryClient } from '@/lib/server-queries';
import StorefrontHomePage from './client';

/** The store's home page, sent with its products already in it (see lib/server-queries). */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const qc = serverQueryClient();
  await prefetchStorePage(qc, slug);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <StorefrontHomePage />
    </HydrationBoundary>
  );
}
