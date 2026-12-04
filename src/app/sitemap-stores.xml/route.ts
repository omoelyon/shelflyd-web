import { BLOCK_ALL_ROBOTS, isMarketplaceHost, sitemapXml, textResponse } from '@/lib/seo';
import { fetchSitemapStores } from '@/lib/storefront/server';
import { STOREFRONT_DOMAIN } from '@/lib/storefront/url';

/**
 * Every open store's home page, at the address search results should show (its own domain when it has one). These
 * are on other addresses than the marketplace, so search engines accept this list once the store domain
 * (shelflyd.shop) is verified in Google Search Console alongside shelflyd.com. Each store's sitemap lists its products.
 */
export async function GET(request: Request) {
  if (!isMarketplaceHost(request.headers.get('host'))) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 3600);
  const stores = await fetchSitemapStores();
  const entries = stores.map((s) => ({
    url: s.customDomain ? `https://${s.customDomain}` : `https://${s.slug}.${STOREFRONT_DOMAIN}`,
    lastModified: s.updatedAt,
  }));
  return textResponse(sitemapXml(entries), 'application/xml', 3600);
}
