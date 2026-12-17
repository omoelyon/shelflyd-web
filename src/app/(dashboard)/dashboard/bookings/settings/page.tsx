'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { sellerBookingsApi, type BookingSettings } from '@/lib/api/bookings';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { getApiError } from '@/lib/utils';
import HoursEditor from '@/components/features/bookings/hours-editor';

const NOTICE = [[0, 'No notice'], [60, '1 hour'], [120, '2 hours'], [180, '3 hours'], [360, '6 hours'], [720, '12 hours'], [1440, '1 day'], [2880, '2 days']] as const;
const AHEAD = [[7, '1 week'], [14, '2 weeks'], [30, '1 month'], [60, '2 months'], [90, '3 months'], [180, '6 months']] as const;
const BUFFER = [[0, 'No gap'], [10, '10 minutes'], [15, '15 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour']] as const;
const STEP = [[15, 'Every 15 minutes'], [30, 'Every 30 minutes'], [60, 'Every hour']] as const;
const CUTOFF = [[0, 'Up to the start'], [2, '2 hours before'], [12, '12 hours before'], [24, '24 hours before'], [48, '2 days before'], [72, '3 days before']] as const;

/** When the store is open, the rules that shape which times customers see, and how they pay. */
export default function BookingSettingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['booking-settings'], queryFn: sellerBookingsApi.settings });
  const [draft, setDraft] = useState<BookingSettings | null>(null);
  const s = draft ?? data;
  const set = (patch: Partial<BookingSettings>) => setDraft({ ...(s as BookingSettings), ...patch });
  const save = useMutation({
    mutationFn: () => sellerBookingsApi.saveSettings(s as BookingSettings),
    onSuccess: (next) => { qc.setQueryData(['booking-settings'], next); setDraft(null); toast.success('Saved. Customers see the new times straight away.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save that.')),
  });
  if (isLoading || !s) return <Skeleton className="h-96 rounded-2xl" />;

  return (
    <div className="max-w-2xl space-y-8 pb-24">
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-(--d-ink)">Opening hours</h2>
          <p className="text-sm text-(--d-muted)">When customers can book. A team member can have their own hours on the Team tab.</p>
        </div>
        <HoursEditor value={s.hours} onChange={(hours) => set({ hours })} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-(--d-ink)">Booking rules</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Pick label="Gap between bookings" hint="Time to clean up or travel" value={s.bufferMinutes} options={BUFFER} onChange={(v) => set({ bufferMinutes: v })} />
          <Pick label="Minimum notice" hint="How soon someone can book" value={s.minNoticeMinutes} options={NOTICE} onChange={(v) => set({ minNoticeMinutes: v })} />
          <Pick label="Book up to" hint="How far ahead" value={s.maxDaysAhead} options={AHEAD} onChange={(v) => set({ maxDaysAhead: v })} />
          <Pick label="Start times" hint="How often times are offered" value={s.slotStepMinutes} options={STEP} onChange={(v) => set({ slotStepMinutes: v })} />
          <Pick label="Free cancellation" hint="Until when customers can cancel or move for free" value={s.cancelCutoffHours} options={CUTOFF} onChange={(v) => set({ cancelCutoffHours: v })} />
        </div>
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-(--d-ink)">How customers pay</h2>
          <p className="text-sm text-(--d-muted)">For all services. A service can have its own rule when you edit it.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
          {(['FULL', 'DEPOSIT'] as const).map((plan) => (
            <button key={plan} type="button" role="radio" aria-checked={s.paymentPlan === plan} onClick={() => set({ paymentPlan: plan, depositType: s.depositType ?? 'PERCENT', depositValue: s.depositValue ?? 30 })}
              className={`rounded-2xl border p-4 text-left ${s.paymentPlan === plan ? 'border-(--d-accent) ring-1 ring-(--d-accent)' : 'border-(--d-line)'}`}>
              <span className="block font-semibold text-(--d-ink)">{plan === 'FULL' ? 'Full payment' : 'Deposit'}</span>
              <span className="block text-sm text-(--d-muted)">{plan === 'FULL' ? 'Customers pay everything when they book.' : 'Customers pay part now, the rest at the appointment.'}</span>
            </button>
          ))}
        </div>
        {s.paymentPlan === 'DEPOSIT' && (
          <div className="space-y-3 rounded-2xl bg-(--d-surface-2) p-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium text-(--d-ink)">Deposit</span>
                <select value={s.depositType ?? 'PERCENT'} onChange={(e) => set({ depositType: e.target.value as 'PERCENT' | 'FIXED' })}
                  className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-(--d-ink)">
                  <option value="PERCENT">A percentage</option>
                  <option value="FIXED">A fixed amount</option>
                </select>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="block font-medium text-(--d-ink)">{s.depositType === 'FIXED' ? 'Amount (₦)' : 'Percentage'}</span>
                <input type="number" min={1} max={s.depositType === 'FIXED' ? undefined : 100} value={s.depositValue ?? ''}
                  onChange={(e) => set({ depositValue: e.target.value === '' ? null : Number(e.target.value) })}
                  className="h-10 w-32 rounded-lg border border-(--d-line) bg-(--d-surface) px-3 text-(--d-ink)" />
              </label>
            </div>
            <label className="flex items-center gap-3 text-sm text-(--d-ink)">
              <Switch checked={s.allowPayInFull} onCheckedChange={(v) => set({ allowPayInFull: v })} />
              Let customers pay everything now if they prefer
            </label>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <label className="block space-y-1.5">
          <span className="text-lg font-semibold text-(--d-ink)">Before you come</span>
          <span className="block text-sm text-(--d-muted)">Shown on the confirmation and in the reminder email: how to prepare, parking, what to bring.</span>
          <textarea rows={3} maxLength={1000} value={s.beforeYouCome ?? ''} onChange={(e) => set({ beforeYouCome: e.target.value })}
            placeholder="Come with clean, moisturised skin. Parking is on the street."
            className="mt-1 w-full rounded-xl border border-(--d-line) bg-(--d-surface) px-3 py-2.5 text-sm text-(--d-ink)" />
        </label>
      </section>

      {draft && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-(--d-line) bg-(--d-surface) px-4 py-3 md:left-[220px]">
          <div className="mx-auto flex max-w-2xl items-center justify-end gap-2">
            <button type="button" onClick={() => setDraft(null)} className="h-11 rounded-xl px-4 text-sm font-semibold text-(--d-muted)">Discard</button>
            <button type="button" onClick={() => save.mutate()} disabled={save.isPending}
              className="h-11 rounded-xl bg-(--d-strong) px-5 text-sm font-semibold text-white disabled:opacity-60">
              {save.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Pick<T extends number>({ label, hint, value, options, onChange }: {
  label: string; hint: string; value: number; options: readonly (readonly [T, string])[]; onChange: (v: number) => void;
}) {
  const known = options.some(([v]) => v === value);
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-(--d-ink)">{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full rounded-xl border border-(--d-line) bg-(--d-surface) px-3 text-sm text-(--d-ink)">
        {!known && <option value={value}>{value}</option>}
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <span className="block text-xs text-(--d-muted)">{hint}</span>
    </label>
  );
}
