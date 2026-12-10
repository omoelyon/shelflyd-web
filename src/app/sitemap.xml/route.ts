import { LEGAL_DOCUMENTS } from '@/lib/legal/documents';
import { publicGuidePaths } from '@/lib/guide';
import { BLOCK_ALL_ROBOTS, isMarketplaceHost, MARKETPLACE_URL, sitemapXml, textResponse } from '@/lib/seo';

/**
 * The marketplace's own pages. Products and stores are listed in each store's sitemap instead (on the store's
 * address, the one search results show), and the list of stores is /sitemap-stores.xml.
 */
export function GET(request: Request) {
  if (!isMarketplaceHost(request.headers.get('host'))) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 3600);
  const pages = ['/', '/products', '/businesses', '/legal', ...LEGAL_DOCUMENTS.map((d) => `/legal/${d.slug}`), ...publicGuidePaths()];
  return textResponse(sitemapXml(pages.map((path) => ({ url: `${MARKETPLACE_URL}${path === '/' ? '' : path}` }))), 'application/xml', 3600);
}
