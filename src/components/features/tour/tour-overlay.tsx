'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { findTarget, type Tour, type TourStep } from './types';

type Side = 'top' | 'bottom' | 'left' | 'right';
interface Box { top: number; left: number; width: number; height: number }
interface Layout { spot: Box | null; top: number; left: number; side: Side | null; arrow: number }

const GAP = 14;     // between the element and the bubble
const MARGIN = 12;  // from the screen's edges
const PAD = 6;      // around the element in the spotlight

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.max(min, n)));

/** Where the bubble goes: the preferred side if it fits, else the first side that does, else the bottom of the screen. */
function layoutFor(rect: DOMRect | null, w: number, h: number, preferred?: Side): Layout {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (!rect) return { spot: null, top: (vh - h) / 2, left: (vw - w) / 2, side: null, arrow: 0 };

  // The spotlight never runs off the screen, even for a tall element.
  const spot: Box = {
    top: Math.max(rect.top - PAD, 4),
    left: Math.max(rect.left - PAD, 4),
    width: Math.min(rect.width + PAD * 2, vw - 8),
    height: Math.min(rect.bottom + PAD, vh - 4) - Math.max(rect.top - PAD, 4),
  };
  const fits: Record<Side, boolean> = {
    bottom: spot.top + spot.height + GAP + h <= vh - MARGIN,
    top: spot.top - GAP - h >= MARGIN,
    right: spot.left + spot.width + GAP + w <= vw - MARGIN,
    left: spot.left - GAP - w >= MARGIN,
  };
  // Something near the bottom of the screen (the phone tab bar) gets its bubble above it, whatever the step prefers.
  const nearBottom = spot.top > vh * 0.65;
  const order: Side[] = [...(nearBottom ? ['top' as Side] : []), ...(preferred ? [preferred] : []), 'bottom', 'top', 'right', 'left'];
  const side = order.find((s) => fits[s]);
  const midX = spot.left + spot.width / 2;
  const midY = spot.top + spot.height / 2;

  if (side === 'bottom' || side === 'top') {
    const left = clamp(midX - w / 2, MARGIN, vw - w - MARGIN);
    const top = side === 'bottom' ? spot.top + spot.height + GAP : spot.top - GAP - h;
    return { spot, top, left, side, arrow: clamp(midX - left, 20, w - 20) };
  }
  if (side === 'right' || side === 'left') {
    const top = clamp(midY - h / 2, MARGIN, vh - h - MARGIN);
    const left = side === 'right' ? spot.left + spot.width + GAP : spot.left - GAP - w;
    return { spot, top, left, side, arrow: clamp(midY - top, 20, h - 20) };
  }
  // Nowhere fits (a big element on a small screen): sit at the bottom, over it.
  return { spot, top: vh - h - MARGIN, left: clamp(midX - w / 2, MARGIN, vw - w - MARGIN), side: null, arrow: 0 };
}

const same = (a: Layout | null, b: Layout) =>
  !!a && a.top === b.top && a.left === b.left && a.side === b.side && a.arrow === b.arrow &&
  (a.spot === b.spot || (!!a.spot && !!b.spot && a.spot.top === b.spot.top && a.spot.left === b.spot.left && a.spot.width === b.spot.width && a.spot.height === b.spot.height));

/** The tour on screen: a dimmed page with a spotlight on one element, and a bubble explaining it. */
export default function TourOverlay({ tour, onClose }: { tour: Tour; onClose: (finished: boolean) => void }) {
  // Only the steps whose element is on this page for this person (worked out once, when the tour opens).
  const steps = useMemo<TourStep[]>(() => tour.steps.filter((s) => !s.target || findTarget(s.target)), [tour]);
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState<Layout | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const bodyId = useId();
  const step = steps[index];
  const last = index === steps.length - 1;

  const close = useCallback((finished: boolean) => onClose(finished), [onClose]);
  const next = useCallback(() => (last ? close(true) : setIndex((i) => i + 1)), [last, close]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // Bring the element into view when the step changes, then put the keyboard on the bubble's main button.
  useLayoutEffect(() => {
    if (!step) return;
    const el = step.target ? findTarget(step.target) : null;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 80 || r.bottom > window.innerHeight - 120) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    primary.current?.focus({ preventScroll: true });
  }, [step]);

  // Follow the element as the page scrolls, resizes or finishes loading: measure every frame, re-render on change.
  useEffect(() => {
    if (!step) return;
    let frame = 0;
    const tick = () => {
      const el = step.target ? findTarget(step.target) : null;
      const b = bubble.current;
      if (b) {
        const nextLayout = layoutFor(el?.getBoundingClientRect() ?? null, b.offsetWidth, b.offsetHeight, step.placement);
        setLayout((prev) => (same(prev, nextLayout) ? prev : nextLayout));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  // Keys: Esc ends the tour, arrows move through it. Focus goes back where it was when the tour closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); close(false); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, [close, next, back]);

  useEffect(() => {
    if (steps.length === 0) close(true);
  }, [steps.length, close]);

  // Slide between steps, but not into place the first time (the bubble would fly in from the corner).
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!layout || settled) return;
    const f = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(f);
  }, [layout, settled]);
  const move = settled ? 'duration-300 ease-out motion-reduce:transition-none' : 'duration-0';

  if (!step) return null;
  const ready = layout !== null;

  return createPortal(
    <div className="tour-root fixed inset-0 z-[200]">
      {/* Clicks on the dimmed page do nothing, so the tour can't be lost by accident. */}
      <div className="absolute inset-0" aria-hidden="true" />
      {layout?.spot ? (
        <div aria-hidden="true" className={`pointer-events-none absolute rounded-xl ring-2 ring-white/70 transition-[top,left,width,height] ${move}`}
          style={{ top: layout.spot.top, left: layout.spot.left, width: layout.spot.width, height: layout.spot.height,
            boxShadow: '0 0 0 9999px rgba(9, 20, 38, 0.62)' }} />
      ) : (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[rgba(9,20,38,0.62)]" />
      )}

      <div ref={bubble} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId}
        className={`absolute transition-[top,left,opacity] ${move} w-[min(340px,calc(100vw-24px))] rounded-2xl border border-(--d-line) bg-(--d-surface) p-4 text-(--d-ink) shadow-[0_18px_50px_rgba(9,20,38,0.28)]`}
        style={{ top: layout?.top ?? 0, left: layout?.left ?? 0, opacity: ready ? 1 : 0 }}>
        {layout?.side && (
          <span aria-hidden="true" className="absolute h-3 w-3 rotate-45 border-(--d-line) bg-(--d-surface)"
            style={
              layout.side === 'bottom' ? { top: -6.5, left: layout.arrow - 6, borderTopWidth: 1, borderLeftWidth: 1 }
              : layout.side === 'top' ? { bottom: -6.5, left: layout.arrow - 6, borderBottomWidth: 1, borderRightWidth: 1 }
              : layout.side === 'right' ? { left: -6.5, top: layout.arrow - 6, borderBottomWidth: 1, borderLeftWidth: 1 }
              : { right: -6.5, top: layout.arrow - 6, borderTopWidth: 1, borderRightWidth: 1 }
            } />
        )}
        <div className="flex items-start gap-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-[15px] font-semibold leading-snug" style={{ fontFamily: 'var(--font-manrope)' }}>{step.title}</h2>
          <button type="button" onClick={() => close(false)} aria-label="Close the tour"
            className="-m-1 rounded-lg p-1 text-(--d-muted) hover:bg-(--d-muted-bg) hover:text-(--d-ink)">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p id={bodyId} className="mt-1.5 text-sm leading-relaxed text-(--d-ink-2)">{step.body}</p>

        <div className="mt-4 flex items-center gap-2">
          {steps.length > 1 && (
            <span className="mr-auto text-xs tabular-nums text-(--d-muted)">{index + 1} of {steps.length}</span>
          )}
          {!last && steps.length > 1 && index === 0 && (
            <button type="button" onClick={() => close(false)} className="rounded-lg px-2.5 py-1.5 text-sm text-(--d-muted) hover:text-(--d-ink)">
              Skip tour
            </button>
          )}
          {index > 0 && (
            <button type="button" onClick={back} className="rounded-lg px-3 py-1.5 text-sm font-medium text-(--d-ink-3) hover:bg-(--d-muted-bg)">
              Back
            </button>
          )}
          <button ref={primary} type="button" onClick={next}
            className={`${steps.length > 1 ? '' : 'ml-auto '}rounded-lg bg-(--d-strong) px-3.5 py-1.5 text-sm font-semibold text-white hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--d-accent)`}>
            {last ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
