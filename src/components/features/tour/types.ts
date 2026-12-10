/**
 * Product tours: bubbles that point at parts of a page and explain them, one step at a time.
 *
 * A step points at an element marked with `data-tour="name"` (an element can carry several names separated by spaces).
 * When more than one element has the name (e.g. the sidebar link and the phone tab bar link), the first one that's
 * visible is used. A step whose element isn't on screen (hidden on phones, not allowed for this role, no data yet) is
 * skipped. A step with no target shows in the middle of the screen.
 */
export interface TourStep {
  /** The `data-tour` name of the element to point at. Leave out for a centred message. */
  target?: string;
  title: string;
  body: string;
  /** Where the bubble goes when there's room; it moves to another side when there isn't. */
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export interface Tour {
  /** Stored once seen, so keep it stable. Bump the suffix (orders-2) to show a changed tour again. */
  id: string;
  /** Pages the tour belongs to. */
  matches: (pathname: string) => boolean;
  /** Start by itself the first time the page is opened (otherwise only from Help → Show me around). */
  auto?: boolean;
  steps: TourStep[];
}

export function tourSelector(name: string): string {
  return `[data-tour~="${name}"]`;
}

/** The first visible element with this tour name, if any. */
export function findTarget(name: string): HTMLElement | null {
  const all = document.querySelectorAll<HTMLElement>(tourSelector(name));
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}
