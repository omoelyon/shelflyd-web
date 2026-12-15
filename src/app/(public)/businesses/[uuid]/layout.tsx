import type { Metadata } from 'next';
import { MARKETPLACE_URL } from '@/lib/seo';
import { fetchStore, storeMetadata } from '@/lib/storefront/server';

interface Props {
  children: React.ReactNode;
  params: Promise<{ uuid: string }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

/** Built on its first visit, then cached and refreshed in the background (see lib/server-queries). */
export function generateStaticParams() {
  return [];
}

/** A store opened on the marketplace: shared like the store itself, and search engines are pointed at the store's own site. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uuid } = await params;
  const ownAddress: Metadata = { alternates: { canonical: `${MARKETPLACE_URL}/businesses/${uuid}` } };
  try {
    const res = await fetch(`${API_URL}/businesses`, { next: { revalidate: 300 } });
    if (!res.ok) return ownAddress;
    const store = ((await res.json()) as { uuid: string; slug: string | null }[]).find((b) => b.uuid === uuid);
    if (!store?.slug) return ownAddress;
    const info = await fetchStore(store.slug);
    return info ? storeMetadata(store.slug, info) : ownAddress;
  } catch {
    return ownAddress;
  }
}

export default function MarketplaceStoreLayout({ children }: Props) {
  return children;
}
