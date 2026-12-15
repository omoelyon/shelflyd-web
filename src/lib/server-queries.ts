import { cache } from 'react';
import { QueryClient, dehydrate, type DehydratedState } from '@tanstack/react-query';
import { normalizeDesign, type StorefrontSection } from '@/lib/storefront/design';
import type { StorefrontInfo } from '@/types';
import type { PublicEvent } from '@/lib/api/events';

/**
 * Public pages fetch their data on the server too, so the HTML a visitor (or a search engine) first receives already
 * contains the products, prices and store details instead of loading placeholders. The data goes into React Query
 * under exactly the keys the page uses in the browser, so the browser carries on from it without asking again.
 *
 * Only public, shopper-facing data, never anything signed-in: one person's details must never end up in another's page.
 *
 * Answers are kept (Next's data cache) for a few minutes, each labelled with the store it belongs to, so a store's
 * pages can be cached whole and served without asking the API on every visit. When a seller changes something the
 * API calls /api/revalidate with that store's labels and only that store's pages are rebuilt (see storeTags). If the
 * API is slow or fails, the page simply loads it in the browser as before.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
const enc = encodeURIComponent;

/** How long a kept answer counts as fresh. Seller changes don't wait for it: they clear their store's labels at once. */
export const CATALOG_TTL = 300;

/**
 * The labels on a store's kept answers. Every label starts with the store, so one store's data can never be served
 * or cleared for another. `stores` covers every store at once (platform-wide switches).
 */
export const storeTags = {
  info: (slug: string) => ['stores', `store:${slug}`],
  catalog: (slug: string) => ['stores', `store:${slug}:catalog`],
};
const MARKET_TAGS = ['market'];
const EVENT_TTL = 60;

/** Gives up after `ms` (the page then loads that part in the browser). Not an AbortSignal: that would stop Next sharing one request between metadata, layout and page. */
function withTimeout<T>(work: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${label}: timed out`)), ms); });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

async function getJson<T>(path: string, tags: string[], revalidate = CATALOG_TTL): Promise<T> {
  const res = await withTimeout(fetch(`${API_URL}${path}`, { next: { revalidate, tags } }), 4000, path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

/** A query client for one page render; staleTime matches the browser's, so it doesn't refetch what it was just handed. */
export function serverQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { staleTime: 60 * 1000, retry: false } } });
}

/** What the page hands to the browser: only queries that succeeded (a failed one is simply fetched in the browser). */
export const dehydrated = (qc: QueryClient): DehydratedState => dehydrate(qc);

/** The published store, once per render however many layouts and pages ask. */
export const storeInfo = cache((slug: string) => getJson<StorefrontInfo>(`/storefront/${enc(slug)}`, storeTags.info(slug)));

// ─── Storefront ──────────────────────────────────────────────────────────────

/** The store's details, as StorefrontLayoutClient asks for them (no draft preview). */
export function prefetchStore(qc: QueryClient, slug: string) {
  return qc.prefetchQuery({ queryKey: ['storefront', slug, null], queryFn: () => storeInfo(slug) });
}

/** The data a list of design sections asks for on first view: the first page of products, featured picks, categories. */
async function prefetchSections(qc: QueryClient, slug: string, sections: StorefrontSection[]) {
  const jobs: Promise<void>[] = [];
  let categories = false;
  for (const section of sections) {
    if (section.hidden) continue;
    if (section.type === 'products') {
      jobs.push(qc.prefetchQuery({
        queryKey: ['storefront', slug, 'products', 0, null],
        queryFn: () => getJson(`/storefront/${enc(slug)}/products?page=0&size=20`, storeTags.catalog(slug)),
      }));
    } else if (section.type === 'featured' && section.props.productIds.length > 0) {
      const ids = section.props.productIds.join(',');
      jobs.push(qc.prefetchQuery({
        queryKey: ['storefront', slug, 'featured', ids],
        queryFn: () => getJson(`/storefront/${enc(slug)}/products/featured?ids=${enc(ids)}`, storeTags.catalog(slug)),
      }));
    } else if (section.type === 'categories' || section.type === 'collections') {
      categories = true;
    }
  }
  if (categories) {
    jobs.push(qc.prefetchQuery({ queryKey: ['storefront', slug, 'categories'], queryFn: () => getJson(`/storefront/${enc(slug)}/categories`, storeTags.catalog(slug)) }));
  }
  await Promise.all(jobs);
}

/** A store page made of sections: the home page, or one of its extra pages (About, Delivery…). */
export async function prefetchStorePage(qc: QueryClient, slug: string, pageId?: string) {
  try {
    const info = await storeInfo(slug);
    const { pages } = normalizeDesign(info.design, info.themeColor);
    const sections = pageId ? pages.custom.find((p) => p.id === pageId)?.sections ?? [] : pages.home.sections;
    await prefetchSections(qc, slug, sections);
  } catch {
    // The store couldn't be loaded here: the browser loads it, as before.
  }
}

export function prefetchStoreProduct(qc: QueryClient, slug: string, productId: string) {
  if (!/^\d+$/.test(productId)) return Promise.resolve();
  return qc.prefetchQuery({
    queryKey: ['storefront', slug, 'product', Number(productId)],
    queryFn: () => getJson(`/storefront/${enc(slug)}/products/${productId}`, storeTags.catalog(slug)),
  });
}

// ─── Marketplace ─────────────────────────────────────────────────────────────

export const prefetchCategories = (qc: QueryClient) =>
  qc.prefetchQuery({ queryKey: ['categories'], queryFn: () => getJson('/categories', MARKET_TAGS) });

export const prefetchBusinesses = (qc: QueryClient) =>
  qc.prefetchQuery({ queryKey: ['businesses'], queryFn: () => getJson('/businesses', MARKET_TAGS) });

/** The first page of the marketplace's products, optionally in one category (?category=Drinks). */
export const prefetchMarketplaceProducts = (qc: QueryClient, category: string) =>
  qc.prefetchQuery({
    queryKey: ['products', 0, category],
    queryFn: () => getJson(`/products?page=0&size=15${category ? `&category=${enc(category)}` : ''}`, MARKET_TAGS),
  });

export const prefetchMarketplaceProduct = (qc: QueryClient, uuid: string) =>
  qc.prefetchQuery({ queryKey: ['product', uuid], queryFn: () => getJson(`/products/${enc(uuid)}`, MARKET_TAGS) });

/** A store's page on the marketplace: the list of stores it's found in, then the store's first page of products. */
export async function prefetchMarketplaceStore(qc: QueryClient, uuid: string) {
  await prefetchBusinesses(qc);
  const store = qc.getQueryData<{ id: number; uuid: string }[]>(['businesses'])?.find((b) => b.uuid === uuid);
  if (!store) return;
  await qc.prefetchQuery({
    queryKey: ['products', 'business', store.id],
    queryFn: () => getJson(`/businesses/${store.id}/products?page=0&size=15`, MARKET_TAGS),
  });
}

// ─── Events ──────────────────────────────────────────────────────────────────

/** An event's market, once per render; null when there's no such live event (a 404), so the page can say "not found". */
export const eventInfo = cache(async (slug: string): Promise<PublicEvent | null> => {
  const res = await withTimeout(fetch(`${API_URL}/events/${enc(slug)}`, { next: { revalidate: EVENT_TTL, tags: ['events', `event:${slug}`] } }), 4000, `/events/${slug}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`/events/${slug}: ${res.status}`);
  return (await res.json()) as PublicEvent;
});

/** The key the event market's product list uses in the browser: search, category and store all empty on first view. */
export const eventProductsKey = (slug: string) => ['event-products', slug, '', '', null] as const;

/** The event and the first page of its products, as the market page asks for them. */
export async function prefetchEvent(qc: QueryClient, slug: string) {
  try {
    const event = await eventInfo(slug);
    if (!event) return null;
    qc.setQueryData(['event', slug], event);
    await qc.prefetchInfiniteQuery({
      queryKey: eventProductsKey(slug),
      queryFn: () => getJson(`/events/${enc(slug)}/products?page=0&size=24`, ['events', `event:${slug}`], EVENT_TTL),
      initialPageParam: 0,
    });
    return event;
  } catch {
    return undefined; // the browser loads it, as before
  }
}
