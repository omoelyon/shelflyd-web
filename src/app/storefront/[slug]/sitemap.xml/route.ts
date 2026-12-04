import { normalizeDesign } from '@/lib/storefront/design';
import { BLOCK_ALL_ROBOTS, isMarketplaceHost, isPrivateHost, sitemapXml, textResponse, type SitemapEntry } from '@/lib/seo';
import { fetchSitemapProducts, fetchStore, siteUrlFor } from '@/lib/storefront/server';

/** A store's sitemap, on its own address: its home page, its extra pages (About, Delivery…) and every product shoppers can see. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const host = request.headers.get('host');
  if (isPrivateHost(host) || isMarketplaceHost(host)) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 3600);
  const { slug } = await params;
  const [info, products] = await Promise.all([fetchStore(slug), fetchSitemapProducts(slug)]);
  if (!info) return new Response('Not found', { status: 404 });

  const siteUrl = siteUrlFor(slug, info);
  // Only the published design: a draft's pages aren't live yet.
  const { pages } = normalizeDesign(info.design, info.themeColor);
  const entries: SitemapEntry[] = [
    { url: siteUrl },
    ...pages.custom.map((p) => ({ url: `${siteUrl}/p/${encodeURIComponent(p.id)}` })),
    ...products.map((p) => ({ url: `${siteUrl}/products/${p.id}`, lastModified: p.updatedAt, images: p.images })),
  ];
  return textResponse(sitemapXml(entries), 'application/xml', 3600);
}
