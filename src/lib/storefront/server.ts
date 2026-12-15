import { canOptimizeImage } from '@/lib/image';
import { CATALOG_TTL, storeTags } from '@/lib/server-queries';
import type { Metadata } from 'next';
import { normalizeDesign } from '@/lib/storefront/design';
import { STOREFRONT_DOMAIN } from '@/lib/storefront/url';
import type { Product, StorefrontInfo } from '@/types';

/** Server-side helpers for the storefront's page metadata (what a shared link looks like in WhatsApp, Facebook, X and search). Nothing here runs in the browser. */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
export const FALLBACK_TITLE = 'Shelflyd store';
export const FALLBACK_DESCRIPTION = 'Shop online with Shelflyd.';

/** The published store details. Never throws: a failure just means generic metadata. Same request (and kept copy) as the page's own, so it's fetched once. */
export async function fetchStore(slug: string): Promise<StorefrontInfo | null> {
  try {
    const res = await fetch(`${API_URL}/storefront/${encodeURIComponent(slug)}`, { next: { revalidate: CATALOG_TTL, tags: storeTags.info(slug) } });
    if (!res.ok) return null;
    return (await res.json()) as StorefrontInfo;
  } catch {
    return null;
  }
}

/** One of the store's products, or null when it doesn't exist or is hidden. */
export async function fetchProduct(slug: string, productId: string): Promise<Product | null> {
  if (!/^\d+$/.test(productId)) return null;
  try {
    const res = await fetch(`${API_URL}/storefront/${encodeURIComponent(slug)}/products/${productId}`, { next: { revalidate: CATALOG_TTL, tags: storeTags.catalog(slug) } });
    if (!res.ok) return null;
    return (await res.json()) as Product;
  } catch {
    return null;
  }
}

/** The address the store is canonical at: its own live domain, else its shelflyd.shop address. */
export function siteUrlFor(slug: string, info: StorefrontInfo | null): string {
  return info?.customDomain ? `https://${info.customDomain}` : `https://${slug}.${STOREFRONT_DOMAIN}`;
}

/** The branded share card drawn for a store (or for one of its products), used when no photo is available. */
export function shareCardUrl(siteUrl: string, slug: string, productId?: string, version?: string): string {
  const query = productId ? `?product=${encodeURIComponent(productId)}${version ? `&v=${version}` : ''}` : '';
  return `${siteUrl}/api/og/store/${encodeURIComponent(slug)}${query}`;
}

/** A short code that changes when what the card shows changes, so apps that cache previews fetch the new one. */
function cardVersion(...parts: (string | number | null | undefined)[]): string {
  let h = 5381;
  for (const ch of parts.map((p) => String(p ?? '')).join('|')) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return h.toString(36);
}

/** The cheapest sensible price to show for a product: its base unit, else the first one. */
export function displayPrice(product: Product): { text: string; plain: string; unit: string } | null {
  const price = product.prices?.find((p) => p.isBaseUnit) ?? product.prices?.[0];
  if (!price) return null;
  const amount = price.price.toLocaleString('en-NG', { minimumFractionDigits: Number.isInteger(price.price) ? 0 : 2, maximumFractionDigits: 2 });
  const symbol = price.currency === 'NGN' ? '₦' : `${price.currency} `;
  // `plain` is for the share card: its only bundled font has no ₦ glyph (it would print an empty box), so it writes the code instead.
  return { text: `${symbol}${amount}`, plain: `${price.currency} ${amount}`, unit: price.unitName };
}

const clip = (text: string, max: number) => (text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`);

interface Page {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  url: string;
  siteName: string;
}

/** Turns page details into the full set of tags: Open Graph (WhatsApp, Facebook, LinkedIn, Telegram) and the X card. */
export function metadataFor(page: Page): Metadata {
  return {
    metadataBase: new URL(page.url),
    title: page.title,
    description: page.description,
    alternates: { canonical: page.url },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      siteName: page.siteName,
      title: page.title,
      description: page.description,
      url: page.url,
      images: [{ url: page.image, width: 1200, height: 630, alt: page.imageAlt }],
    },
    twitter: { card: 'summary_large_image', title: page.title, description: page.description, images: [page.image] },
  };
}

/** What the store itself looks like when shared: its own search title/description/image, else its name, description and a branded card. */
export function storeMetadata(slug: string, info: StorefrontInfo): Metadata {
  // Only the published design is used: a private draft preview must never leak into what crawlers see.
  const { seo } = normalizeDesign(info.design, info.themeColor);
  const siteUrl = siteUrlFor(slug, info);
  return metadataFor({
    title: seo.title.trim() || info.name || FALLBACK_TITLE,
    description: clip(seo.description.trim() || info.description?.trim() || `Shop ${info.name} online.`, 200),
    image: seo.image.trim() || shareCardUrl(siteUrl, slug),
    imageAlt: `${info.name} on Shelflyd`,
    url: siteUrl,
    siteName: info.name,
  });
}

/** A product when shared: its name and store, a short line with price and availability, and its first photo (or the branded card). */
export function productMetadata(slug: string, info: StorefrontInfo, product: Product): Metadata {
  const siteUrl = siteUrlFor(slug, info);
  const price = displayPrice(product);
  const status = product.status === 'OUT_OF_STOCK' ? 'Sold out' : product.status === 'COMING_SOON' ? 'Coming soon' : null;
  const lead = [price ? `${price.text} / ${price.unit}` : null, status, info.name].filter(Boolean).join(' · ');
  const detail = product.description?.trim();
  const photo = product.images?.[0] || product.image || '';
  // Our card (photo, name, price, store) as a small JPEG; a photo on another website is used as it is.
  const ownPhotoOrNone = !photo || canOptimizeImage(photo);
  return metadataFor({
    title: `${product.name} · ${info.name}`,
    description: clip(detail ? `${lead}. ${detail}` : lead, 200),
    image: ownPhotoOrNone || !photo.startsWith('https://')
      ? shareCardUrl(siteUrl, slug, String(product.id), cardVersion(photo, product.name, price?.plain, price?.unit, info.name, info.logo))
      : photo,
    imageAlt: product.name,
    url: `${siteUrl}/products/${product.id}`,
    siteName: info.name,
  });
}

/** An extra page (About, Delivery…) when shared: its title with the store's name, and the store's own description and image. */
export function customPageMetadata(slug: string, info: StorefrontInfo, pageId: string): Metadata | null {
  const { pages, seo } = normalizeDesign(info.design, info.themeColor);
  const page = pages.custom.find((p) => p.id === pageId);
  if (!page) return null;
  const siteUrl = siteUrlFor(slug, info);
  return metadataFor({
    title: `${page.title} · ${info.name}`,
    description: clip(seo.description.trim() || info.description?.trim() || `${page.title} at ${info.name}.`, 200),
    image: seo.image.trim() || shareCardUrl(siteUrl, slug),
    imageAlt: `${info.name} on Shelflyd`,
    url: `${siteUrl}/p/${pageId}`,
    siteName: info.name,
  });
}

// ─── Search engines: sitemaps and product structured data ────────────────────

export interface SitemapStore {
  slug: string;
  customDomain: string | null;
  updatedAt: string | null;
}

export interface SitemapProduct {
  id: number;
  name: string;
  images: string[];
  updatedAt: string | null;
}

/** Every open store, for the marketplace's store sitemap. Never throws; reused for an hour. */
export async function fetchSitemapStores(): Promise<SitemapStore[]> {
  try {
    const res = await fetch(`${API_URL}/sitemap/stores`, { next: { revalidate: 3600 } });
    return res.ok ? ((await res.json()) as SitemapStore[]) : [];
  } catch {
    return [];
  }
}

/** A store's products shoppers can see, for its sitemap. Never throws; reused for an hour. */
export async function fetchSitemapProducts(slug: string): Promise<SitemapProduct[]> {
  try {
    const res = await fetch(`${API_URL}/sitemap/stores/${encodeURIComponent(slug)}/products`, { next: { revalidate: 3600 } });
    return res.ok ? ((await res.json()) as SitemapProduct[]) : [];
  } catch {
    return [];
  }
}

/** An open store by its id (the marketplace's product pages only know the store's id). Never throws. */
export async function fetchStoreSlugById(businessId: number): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/businesses/${businessId}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return ((await res.json()) as { slug?: string | null }).slug ?? null;
  } catch {
    return null;
  }
}

const AVAILABILITY: Record<string, string> = {
  IN_STOCK: 'https://schema.org/InStock',
  OUT_OF_STOCK: 'https://schema.org/OutOfStock',
  // Not on sale yet: shoppers can't buy it today.
  COMING_SOON: 'https://schema.org/OutOfStock',
};

/**
 * What Google reads to show a product with its price, availability and store in search results (schema.org Product).
 * Only what the page itself shows: name, photos, description, the base-unit price and whether it's in stock.
 */
export function productJsonLd(slug: string, info: StorefrontInfo, product: Product): Record<string, unknown> {
  const siteUrl = siteUrlFor(slug, info);
  const url = `${siteUrl}/products/${product.id}`;
  const price = product.prices?.find((p) => p.isBaseUnit) ?? product.prices?.[0];
  const images = (product.images?.length ? product.images : product.image ? [product.image] : []).filter((src) => src.startsWith('https://'));
  const seller = { '@type': 'Organization', name: info.name, url: siteUrl };
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url,
    sku: String(product.id),
    ...(images.length && { image: images }),
    ...(product.description?.trim() && { description: clip(product.description.trim(), 5000) }),
    brand: { '@type': 'Brand', name: info.name },
    ...(price && {
      offers: {
        '@type': 'Offer',
        url,
        price: price.price.toFixed(2),
        priceCurrency: price.currency,
        availability: AVAILABILITY[product.status] ?? 'https://schema.org/InStock',
        itemCondition: 'https://schema.org/NewCondition',
        seller,
      },
    }),
  };
}
