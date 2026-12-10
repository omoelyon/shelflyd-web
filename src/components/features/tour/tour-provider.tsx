'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/stores/auth.store';
import TourOverlay from './tour-overlay';
import { findTarget, type Tour } from './types';

interface TourContextValue {
  /** The tour for the page you're on, if it has one. */
  tour: Tour | null;
  /** Show the page's tour now (Help → Show me around). */
  start: () => void;
}

const TourContext = createContext<TourContextValue>({ tour: null, start: () => {} });

export function useTour(): TourContextValue {
  return useContext(TourContext);
}

/** Tours each person has finished or skipped, kept in this browser. */
const storageKey = (userId: string | number) => `mm_tours_seen:${userId}`;

function seenTours(userId: string | number): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function markSeen(userId: string | number, tourId: string) {
  try {
    const seen = seenTours(userId);
    seen.add(tourId);
    localStorage.setItem(storageKey(userId), JSON.stringify([...seen]));
  } catch {
    // Private browsing or storage full: the tour may show again next time, which is harmless.
  }
}

/**
 * Runs the tours for one area (the seller dashboard, the organiser area, the admin). A page's tour starts by itself the
 * first time that person opens it, once the page has drawn the first thing it points at. It never starts during a new
 * seller's welcome steps (?welcome=1), which already say what to do next.
 */
export default function TourProvider({ tours, children }: { tours: Tour[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const userId = useAuthStore((s) => s.user?.id);
  const [active, setActive] = useState<Tour | null>(null);
  const tour = useMemo(() => tours.find((t) => t.matches(pathname)) ?? null, [tours, pathname]);

  // Leaving the page ends its tour.
  const [shownOn, setShownOn] = useState(pathname);
  if (shownOn !== pathname) {
    setShownOn(pathname);
    if (active) setActive(null);
  }

  useEffect(() => {
    if (!tour?.auto || userId == null || active) return;
    if (new URLSearchParams(window.location.search).get('welcome') === '1') return;
    if (seenTours(userId).has(tour.id)) return;
    const first = tour.steps.find((s) => s.target)?.target;
    let tries = 0;
    // Give the page a moment to load its data, then start once the first thing to point at is there (or give up).
    const timer = window.setInterval(() => {
      tries += 1;
      if (tries < 3) return;
      if (!first || findTarget(first)) {
        window.clearInterval(timer);
        setActive(tour);
      } else if (tries > 25) {
        window.clearInterval(timer);
      }
    }, 300);
    return () => window.clearInterval(timer);
  }, [tour, userId, active]);

  const start = useCallback(() => { if (tour) setActive(tour); }, [tour]);
  const close = useCallback(() => {
    if (active && userId != null) markSeen(userId, active.id);
    setActive(null);
  }, [active, userId]);

  const value = useMemo(() => ({ tour, start }), [tour, start]);

  return (
    <TourContext.Provider value={value}>
      {children}
      {active && <TourOverlay key={active.id} tour={active} onClose={close} />}
    </TourContext.Provider>
  );
}
