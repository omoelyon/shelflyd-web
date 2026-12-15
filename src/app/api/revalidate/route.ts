import { revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';

/**
 * Called by the API right after a seller's change is saved (a product, price, design, setting or domain), with the
 * labels of what changed, e.g. ["store:kemi-bakes:catalog"]. Only that store's kept pages and data are cleared, so
 * the next visitor sees the change without waiting for the cache to run out.
 *
 * Protected by a shared secret (REVALIDATE_SECRET, set on both the API and this site). Only our own label shapes are
 * accepted, so the call can never clear anything else.
 */
const ALLOWED = /^(stores|market|events|store:[a-z0-9-]{1,80}(:catalog)?|event:[a-z0-9-]{1,80})$/;
const MAX_TAGS = 50;

function secretMatches(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get('x-revalidate-secret'))) {
    return Response.json({ error: 'Not allowed' }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
  const tags = Array.isArray(body?.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && ALLOWED.test(t)) : [];
  if (tags.length === 0 || tags.length > MAX_TAGS) {
    return Response.json({ error: `Send 1–${MAX_TAGS} known tags` }, { status: 400 });
  }
  // expire: 0 = gone at once, so the seller sees their change on the very next visit (not one visit later).
  for (const tag of new Set(tags)) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags });
}
