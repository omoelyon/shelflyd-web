'use client';

import { Clock, MapPin } from 'lucide-react';
import type { PickupLocation } from '@/lib/api/pickup';
import { cn } from '@/lib/utils';

/** The store's pickup stations as large tappable cards; the shopper picks where they'll collect. */
export default function PickupStationPicker({
  stations,
  value,
  onChange,
}: {
  stations: PickupLocation[];
  value: number | null;
  onChange: (id: number) => void;
}) {
  return (
    <div className="space-y-2.5" role="radiogroup" aria-label="Pickup station">
      <p className="text-sm text-muted-foreground">Where would you like to collect it?</p>
      {stations.map((s) => {
        const selected = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(s.id)}
            className={cn(
              'flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors',
              selected ? 'border-[color:var(--sf-accent,#091426)] bg-[color:var(--sf-accent-soft,#f1f5f9)]' : 'border-border hover:border-muted-foreground',
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                selected ? 'bg-[color:var(--sf-accent,#091426)] text-[color:var(--sf-accent-fg,#ffffff)]' : 'bg-muted text-muted-foreground',
              )}
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{s.name}</span>
              <span className="block text-sm text-muted-foreground">{s.address}</span>
              {s.hours && (
                <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {s.hours}
                </span>
              )}
              {s.note && <span className="mt-1 block text-xs text-muted-foreground">{s.note}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
