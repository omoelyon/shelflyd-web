import { ADMIN_HOST, APP_DOMAIN, DASHBOARD_HOST } from '@/lib/storefront/url';

/**
 * Search-engine helpers shared by robots.txt, the sitemaps and the proxy. Kept free of Node-only APIs so the proxy can
 * use them too.
 */

/** The marketplace's one public address, the one search results should show (shelflyd.com redirects here). */
export const MARKETPLACE_URL = `https://www.${APP_DOMAIN}`;

const hostOnly = (raw: string | null | undefined) => (raw ?? '').trim().toLowerCase().replace(/:\d+$/, '');

/** The marketplace itself (shelflyd.com or www.shelflyd.com). */
export function isMarketplaceHost(raw: string | null | undefined): boolean {
  const host = hostOnly(raw);
  return host === APP_DOMAIN || host === `www.${APP_DOMAIN}`;
}

/**
 * Addresses that must never show up in search results: this computer, staging and preview deployments
 * (*.railway.app, *.vercel.app), bare IP addresses, and the private dashboard and admin.
 */
export function isPrivateHost(raw: string | null | undefined): boolean {
  const host = hostOnly(raw);
  if (!host) return true;
  if (host === DASHBOARD_HOST || host === ADMIN_HOST) return true;
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host.endsWith('.localhost')) return true;
  if (host.endsWith('.railway.app') || host.endsWith('.vercel.app')) return true;
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
}

/** robots.txt that keeps every search engine out. */
export const BLOCK_ALL_ROBOTS = 'User-agent: *\nDisallow: /\n';

export function textResponse(body: string, contentType: string, maxAgeSeconds: number): Response {
  return new Response(body, {
    headers: {
      'Content-Type': `${contentType}; charset=utf-8`,
      'Cache-Control': `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds}`,
    },
  });
}

export interface SitemapEntry {
  url: string;
  lastModified?: string | Date | null;
  images?: string[];
}

const xmlEscape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function isoDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** A sitemap in the standard format (sitemaps.org), with Google's image extension for product photos. */
export function sitemapXml(entries: SitemapEntry[]): string {
  const rows = entries.map((e) => {
    const lastmod = isoDate(e.lastModified);
    const images = (e.images ?? []).filter((src) => src.startsWith('https://')).slice(0, 5);
    return [
      '<url>',
      `<loc>${xmlEscape(e.url)}</loc>`,
      lastmod ? `<lastmod>${lastmod}</lastmod>` : '',
      ...images.map((src) => `<image:image><image:loc>${xmlEscape(src)}</image:loc></image:image>`),
      '</url>',
    ].join('');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...rows,
    '</urlset>',
    '',
  ].join('\n');
}

/** Structured data as a <script type="application/ld+json"> body: JSON with "<" escaped so it can't close the tag. */
export const jsonLdText = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
