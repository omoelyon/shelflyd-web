import type { Metadata } from 'next';
import { MARKETPLACE_URL } from '@/lib/seo';
import { CATALOG_TTL } from '@/lib/server-queries';
import { fetchProduct, fetchStore, fetchStoreSlugById, productMetadata } from '@/lib/storefront/server';

interface Props {
  children: React.ReactNode;
  params: Promise<{ uuid: string }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';

/** Built on its first visit, then cached and refreshed in the background (see lib/server-queries). */
export function generateStaticParams() {
  return [];
}

/**
 * A product opened on the marketplace. It's the same product as on its store's own site, so search engines are
 * pointed at the store's page (canonical): one address collects the product's ranking, and it's the seller's.
 * Shared links still show the product's name, price and photo.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { uuid } = await params;
  const ownAddress: Metadata = { alternates: { canonical: `${MARKETPLACE_URL}/products/${uuid}` } };
  try {
    const res = await fetch(`${API_URL}/products/${encodeURIComponent(uuid)}`, { next: { revalidate: CATALOG_TTL, tags: ['market'] } });
    if (!res.ok) return ownAddress;
    const { id, businessId } = (await res.json()) as { id: number; businessId: number };
    const slug = await fetchStoreSlugById(businessId);
    if (!slug) return ownAddress;
    const [info, product] = await Promise.all([fetchStore(slug), fetchProduct(slug, String(id))]);
    if (!info || !product) return ownAddress;
    return productMetadata(slug, info, product);
  } catch {
    return ownAddress;
  }
}

export default function MarketplaceProductLayout({ children }: Props) {
  return children;
}
