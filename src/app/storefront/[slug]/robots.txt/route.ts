import { BLOCK_ALL_ROBOTS, isMarketplaceHost, isPrivateHost, textResponse } from '@/lib/seo';
import { fetchStore, siteUrlFor } from '@/lib/storefront/server';

/**
 * robots.txt on a store's own address (acme.shelflyd.shop/robots.txt or theirbrand.com/robots.txt arrive here). On
 * staging or this computer, where stores are /storefront/<slug> pages, search engines are kept out.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const host = request.headers.get('host');
  if (isPrivateHost(host) || isMarketplaceHost(host)) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 3600);
  const { slug } = await params;
  const info = await fetchStore(slug);
  if (!info) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 300);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /payment',
    'Disallow: /api/v1/',
    'Disallow: /api/auth/',
    '',
    `Sitemap: ${siteUrlFor(slug, info)}/sitemap.xml`,
    '',
  ].join('\n');
  return textResponse(body, 'text/plain', 3600);
}
