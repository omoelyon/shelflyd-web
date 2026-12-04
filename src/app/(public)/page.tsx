import type { Metadata } from 'next';
import { HydrationBoundary } from '@tanstack/react-query';
import { MARKETPLACE_URL } from '@/lib/seo';
import { dehydrated, prefetchBusinesses, prefetchCategories, serverQueryClient } from '@/lib/server-queries';
import HomePage from './client';

export const metadata: Metadata = { alternates: { canonical: MARKETPLACE_URL } };

/** The marketplace home page, sent with its categories and featured businesses already in it. */
export default async function Page() {
  const qc = serverQueryClient();
  await Promise.all([prefetchCategories(qc), prefetchBusinesses(qc)]);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <HomePage />
    </HydrationBoundary>
  );
}
