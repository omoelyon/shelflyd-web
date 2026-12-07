/**
 * Which event market the shopper is browsing, so items they add to their cart count as sales at that event. Set when
 * the event's market page opens; lasts 12 hours. Only the event's address is kept, in this browser.
 */
const KEY = 'mm_event';
const LASTS_MS = 12 * 60 * 60 * 1000;

export function rememberEvent(slug: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ slug, at: Date.now() }));
  } catch {
    // Private mode or storage full: the sale just isn't counted for the event.
  }
}

export function currentEvent(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { slug?: unknown; at?: unknown } | null;
    if (!saved || typeof saved.slug !== 'string' || typeof saved.at !== 'number') return undefined;
    if (Date.now() - saved.at > LASTS_MS) {
      localStorage.removeItem(KEY);
      return undefined;
    }
    return saved.slug;
  } catch {
    return undefined;
  }
}
