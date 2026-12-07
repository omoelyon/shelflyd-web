'use client';

import { CalendarDays, MapPin } from 'lucide-react';
import type { CartEvent } from '@/types';
import { dayLabel, hoursLabel } from '@/lib/events';
import { cn } from '@/lib/utils';

/** "Collect at the event": where, and which of the event's remaining days the shopper will collect on. */
export default function EventCollectPicker({
  event,
  value,
  onChange,
}: {
  event: CartEvent;
  value: string | null;
  onChange: (date: string) => void;
}) {
  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Collect from the store&apos;s stand at <span className="font-medium text-foreground">{event.name}</span>
          {event.venue ? `, ${event.venue}` : ''}. Show your pickup code when you collect.
        </span>
      </p>
      <div role="radiogroup" aria-label="Which day will you collect?" className="grid gap-2 sm:grid-cols-2">
        {event.collectDays.map((d) => {
          const on = value === d.date;
          return (
            <button
              key={d.date}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(d.date)}
              className={cn(
                'flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-colors',
                on ? 'border-[color:var(--sf-accent,var(--primary))] bg-[color:var(--sf-accent-soft,#f1f5f9)] dark:bg-white/5' : 'border-border hover:border-muted-foreground',
              )}
            >
              <span className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                on ? 'bg-[color:var(--sf-accent,var(--primary))] text-[color:var(--sf-accent-fg,var(--primary-foreground))]' : 'bg-muted text-muted-foreground',
              )}>
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{dayLabel(d.date)}</span>
                <span className="block text-xs text-muted-foreground tabular-nums">{hoursLabel(d)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The checkout's choice between collecting at the event and the store's usual pickup, kept in one place for both checkouts. */
export function eventCollectState(event: CartEvent | null | undefined, orderType: string, choseEvent: boolean | null, chosenDay: string | null) {
  const days = event?.collectDays ?? [];
  const offered = days.length > 0;
  const atEvent = offered && orderType === 'PICKUP' && (choseEvent ?? true);
  const day = atEvent ? (chosenDay && days.some((d) => d.date === chosenDay) ? chosenDay : days[0].date) : null;
  return { offered, atEvent, day };
}
