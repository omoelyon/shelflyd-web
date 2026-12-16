import { revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';

/**
 * Called by the API right after a seller's change is saved (a product, price, design, setting or domain), so only
 * that store's kept pages and data are cleared and the next visitor sees the change without waiting for the cache.
 *
 * Works with no setup. The call is just a nudge: this asks the API which stores changed in the last few minutes
 * (GET /storefront/_changes) and clears those. Anyone can send a nudge, but all it can do is re-check stores that
 * really did change, so nothing needs protecting.
 *
 * Optional: with REVALIDATE_SECRET set here and on the API (the same value), a call carrying that secret is trusted
 * and the labels it sends are cleared directly, without asking the API.
 *
 * Only our own label shapes are ever cleared, so a call can never clear anything else.
 */
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
const ALLOWED = /^(stores|market|events|store:[a-z0-9-]{1,80}(:catalog)?|event:[a-z0-9-]{1,80})$/;
const MAX_TAGS = 50;
/** On a fresh server (nothing pulled yet), how far back to look: comfortably covers the nudge that woke us. */
const FIRST_LOOK_MS = 2 * 60 * 1000;

/** The API's clock at the last pull, per server instance; the next pull asks only for what changed since. */
let pulledUpTo: number | null = null;

function secretMatches(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const known = (tags: unknown): string[] =>
  Array.isArray(tags) ? [...new Set(tags.filter((t): t is string => typeof t === 'string' && ALLOWED.test(t)))].slice(0, MAX_TAGS) : [];

/** Asks the API what changed since the last pull. */
async function pullChanges(): Promise<string[]> {
  const since = pulledUpTo ?? Date.now() - FIRST_LOOK_MS;
  const res = await fetch(`${API_URL}/storefront/_changes?since=${since}`, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`changes: ${res.status}`);
  const body = (await res.json()) as { now?: number; tags?: unknown };
  // A little overlap with the next pull, so a change saved in the same instant isn't missed (clearing twice is harmless).
  if (typeof body.now === 'number') pulledUpTo = body.now - 1000;
  return known(body.tags);
}

export async function POST(request: Request) {
  let tags: string[];
  if (process.env.REVALIDATE_SECRET) {
    if (!secretMatches(request.headers.get('x-revalidate-secret'))) {
      return Response.json({ error: 'Not allowed' }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as { tags?: unknown } | null;
    tags = known(body?.tags);
  } else {
    try {
      tags = await pullChanges();
    } catch {
      return Response.json({ error: 'Could not ask the API what changed' }, { status: 502 });
    }
  }
  // expire: 0 = gone at once, so the seller sees their change on the very next visit (not one visit later).
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return Response.json({ revalidated: tags });
}
