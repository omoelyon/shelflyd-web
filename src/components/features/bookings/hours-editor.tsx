'use client';

import { DAY_KEYS, DAY_LABEL, type Hours } from '@/lib/api/bookings';
import { Switch } from '@/components/ui/switch';

/** Seven rows: open or closed, and from–to, for each day of the week. */
export default function HoursEditor({ value, onChange }: { value: Hours; onChange: (h: Hours) => void }) {
  const set = (key: string, patch: Partial<Hours['days'][string]>) =>
    onChange({ days: { ...value.days, [key]: { ...value.days[key], ...patch } } });
  return (
    <div className="divide-y divide-(--d-line) rounded-2xl border border-(--d-line)">
      {DAY_KEYS.map((k) => {
        const d = value.days[k] ?? { open: false, from: '09:00', to: '18:00' };
        return (
          <div key={k} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <label className="flex w-36 items-center gap-3 text-sm font-medium text-(--d-ink)">
              <Switch checked={d.open} onCheckedChange={(open) => set(k, { open })} aria-label={`Open on ${DAY_LABEL[k]}`} />
              {DAY_LABEL[k]}
            </label>
            {d.open ? (
              <div className="flex items-center gap-2 text-sm">
                <input type="time" value={d.from} onChange={(e) => set(k, { from: e.target.value })} aria-label={`${DAY_LABEL[k]} opens`}
                  className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-(--d-ink)" />
                <span className="text-(--d-muted)">to</span>
                <input type="time" value={d.to} onChange={(e) => set(k, { to: e.target.value })} aria-label={`${DAY_LABEL[k]} closes`}
                  className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-(--d-ink)" />
              </div>
            ) : (
              <span className="text-sm text-(--d-muted)">Closed</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Monday to Saturday, 9am to 6pm: a starting point. */
export function defaultHours(): Hours {
  return { days: Object.fromEntries(DAY_KEYS.map((k) => [k, { open: k !== 'sun', from: '09:00', to: '18:00' }])) };
}
