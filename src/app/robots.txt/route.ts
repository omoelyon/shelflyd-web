import { BLOCK_ALL_ROBOTS, isMarketplaceHost, MARKETPLACE_URL, textResponse } from '@/lib/seo';

/**
 * robots.txt for the marketplace. Every other address that reaches this (staging, this computer, the dashboard and
 * admin addresses) keeps search engines out entirely. A store's own address has its own, under /storefront/[slug].
 */
export function GET(request: Request) {
  if (!isMarketplaceHost(request.headers.get('host'))) return textResponse(BLOCK_ALL_ROBOTS, 'text/plain', 3600);
  const body = [
    'User-agent: *',
    'Allow: /',
    // Personal and sign-in pages: nothing for a search result, and some are only for one shopper.
    'Disallow: /account',
    'Disallow: /auth',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /payment',
    'Disallow: /invites',
    'Disallow: /dashboard',
    'Disallow: /admin',
    'Disallow: /storefront-preview',
    // The data the pages are built from (/api/og share pictures stay open: link previews need them).
    'Disallow: /api/v1/',
    'Disallow: /api/auth/',
    '',
    `Sitemap: ${MARKETPLACE_URL}/sitemap.xml`,
    `Sitemap: ${MARKETPLACE_URL}/sitemap-stores.xml`,
    '',
  ].join('\n');
  return textResponse(body, 'text/plain', 3600);
}
