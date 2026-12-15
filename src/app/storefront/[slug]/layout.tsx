import type { Metadata } from 'next';
import { HydrationBoundary } from '@tanstack/react-query';
import { dehydrated, prefetchStore, serverQueryClient } from '@/lib/server-queries';
import StorefrontLayoutClient from '@/components/storefront/storefront-layout-client';
import { FALLBACK_DESCRIPTION, FALLBACK_TITLE, fetchStore, storeMetadata } from '@/lib/storefront/server';

interface Props {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * No stores are built ahead of time; returning an empty list lets each store's pages be built on their first visit and
 * then kept and served from the cache (refreshed in the background, or at once when the seller changes something).
 */
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const info = await fetchStore(slug);
  if (!info) return { title: FALLBACK_TITLE, description: FALLBACK_DESCRIPTION };
  return storeMetadata(slug, info);
}

/** Every store page, sent with the store's name, logo and design already in it (see lib/server-queries). */
export default async function StorefrontLayout({ children, params }: Props) {
  const { slug } = await params;
  const qc = serverQueryClient();
  await prefetchStore(qc, slug);
  return (
    <HydrationBoundary state={dehydrated(qc)}>
      <StorefrontLayoutClient slug={slug}>{children}</StorefrontLayoutClient>
    </HydrationBoundary>
  );
}
