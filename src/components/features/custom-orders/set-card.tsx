'use client';

import { dayOf, unitLabel, type MeasureSet } from '@/lib/api/custom-orders';
import { Card } from './ui';

/** One set of measurements in the dashboard: garment, who took it and when, and the numbers. */
export default function SetCard({ set: s, compact }: { set: MeasureSet; compact?: boolean }) {
  return (
    <Card className={compact ? 'p-4 shadow-none ring-1 ring-(--d-line)' : undefined}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-bold">{s.garment}</h2>
        <p className="text-xs text-(--d-muted)">{s.takenBy} · {dayOf(s.takenAt)} · {unitLabel(s.unit)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {s.values.map((v) => (
          <div key={v.label} className="rounded-xl bg-(--d-surface-2) px-3 py-2">
            <dt className="text-xs text-(--d-muted)">{v.label}</dt>
            <dd className="text-base font-bold tabular-nums">{v.value}</dd>
          </div>
        ))}
      </dl>
      {s.notes && <p className="text-sm text-(--d-ink-3)">{s.notes}</p>}
    </Card>
  );
}
