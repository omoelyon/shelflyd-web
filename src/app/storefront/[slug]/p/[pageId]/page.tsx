import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchStorePage, serverQueryClient } from '@/lib/server-queries';
import StorefrontCustomPage from './client';

interface Props {
  params: Promise<{ slug: string; pageId: string }>;
}

/** One of the store's extra pages (About, Delivery…), sent with its content already in it. */
export default async function Page({ params }: Props) {
  const { slug, pageId } = await params;
  const qc = serverQueryClient();
  await prefetchStorePage(qc, slug, pageId);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <StorefrontCustomPage params={params} />
    </HydrationBoundary>
  );
}
