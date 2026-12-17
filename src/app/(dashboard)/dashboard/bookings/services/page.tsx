'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDay, formatDuration, formatTime, sellerBookingsApi, lagosToIso, type BookableService, type LocationMode } from '@/lib/api/bookings';

const OWNER_LOCATION: Record<LocationMode, string> = { AT_BUSINESS: 'At my place', AT_CUSTOMER: "At the customer's", ONLINE: 'Online' };
import { formatMoney } from '@/lib/money';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getApiError } from '@/lib/utils';
import ServiceEditor from '@/components/features/bookings/service-editor';

/** The store's services, grouped as customers see them, with adding, editing and a class's dates. */
export default function BookingServicesPage() {
  const qc = useQueryClient();
  const { data: services = [], isLoading } = useQuery({ queryKey: ['booking-services'], queryFn: sellerBookingsApi.services });
  const { data: staff = [] } = useQuery({ queryKey: ['booking-staff'], queryFn: sellerBookingsApi.staff });
  const { data: settings } = useQuery({ queryKey: ['booking-settings'], queryFn: sellerBookingsApi.settings });
  const [editing, setEditing] = useState<BookableService | 'new' | null>(null);
  const [dates, setDates] = useState<BookableService | null>(null);
  const groups = useMemo(() => Array.from(new Set(services.map((s) => s.group).filter((g): g is string => !!g))), [services]);
  const remove = useMutation({
    mutationFn: (id: number) => sellerBookingsApi.deleteService(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['booking-services'] }); toast.success('Removed from your store.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t remove it.')),
  });

  if (editing) {
    return <ServiceEditor service={editing === 'new' ? null : editing} staff={staff} settings={settings} groups={groups} onClose={() => setEditing(null)} />;
  }

  const byGroup = new Map<string, BookableService[]>();
  for (const s of services) byGroup.set(s.group ?? 'Other services', [...(byGroup.get(s.group ?? 'Other services') ?? []), s]);

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-(--d-muted)">{services.length ? `${services.length} ${services.length === 1 ? 'service' : 'services'} on your store` : 'What customers can book'}</p>
        <button type="button" onClick={() => setEditing('new')}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-(--d-strong) px-4 text-sm font-semibold text-white">
          <Plus className="h-4 w-4" /> Add a service
        </button>
      </div>

      {isLoading ? <Skeleton className="h-48 rounded-2xl" /> : services.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-(--d-line) p-8 text-center">
          <p className="font-semibold text-(--d-ink)">Add your first service</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-(--d-muted)">For example: studio makeup, a home cleaning, a laundry pickup or a beginners class. Customers see it on your store straight away.</p>
        </div>
      ) : (
        [...byGroup.entries()].map(([group, list]) => (
          <section key={group} className="space-y-2">
            <h2 className="text-sm font-semibold text-(--d-muted)">{group}</h2>
            <ul className="divide-y divide-(--d-line) overflow-hidden rounded-2xl bg-(--d-surface) shadow-card-md">
              {list.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-semibold text-(--d-ink)">
                      {s.name}
                      {s.kind === 'CLASS' && <span className="rounded bg-(--d-accent-soft) px-1.5 py-0.5 text-[10px] font-semibold text-(--d-accent)">Class</span>}
                      {s.hidden && <span className="inline-flex items-center gap-1 rounded bg-(--d-surface-2) px-1.5 py-0.5 text-[10px] font-semibold text-(--d-muted)"><EyeOff className="h-3 w-3" />Hidden</span>}
                    </span>
                    <span className="block text-sm text-(--d-muted)">
                      {[
                        s.options.length > 1 ? `${s.options.length} options` : null,
                        s.minDuration === s.maxDuration ? formatDuration(s.minDuration) : `${formatDuration(s.minDuration)}–${formatDuration(s.maxDuration)}`,
                        OWNER_LOCATION[s.locationMode],
                        s.fromPrice != null ? `${s.options.length > 1 ? 'from ' : ''}${formatMoney(s.fromPrice)}` : null,
                        s.payment.plan === 'DEPOSIT' ? 'deposit' : null,
                      ].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  <span className="flex gap-1">
                    {s.kind === 'CLASS' && (
                      <button type="button" onClick={() => setDates(s)} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-(--d-line) px-3 text-sm font-medium text-(--d-ink)">
                        <CalendarPlus className="h-4 w-4" /> Dates
                      </button>
                    )}
                    <button type="button" onClick={() => setEditing(s)} aria-label={`Edit ${s.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-(--d-surface-2)">
                      <Pencil className="h-4 w-4 text-(--d-muted)" />
                    </button>
                    <button type="button" aria-label={`Remove ${s.name}`} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-red-50"
                      onClick={() => { if (window.confirm(`Remove ${s.name} from your store? Bookings already made stay.`)) remove.mutate(s.id); }}>
                      <Trash2 className="h-4 w-4 text-red-700" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      {dates && <ClassDates service={dates} onClose={() => setDates(null)} />}
    </div>
  );
}

function ClassDates({ service, onClose }: { service: BookableService; onClose: () => void }) {
  const qc = useQueryClient();
  const key = ['booking-sessions', service.id];
  const { data = [], isLoading } = useQuery({ queryKey: key, queryFn: () => sellerBookingsApi.sessions(service.id) });
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [length, setLength] = useState(service.minDuration || 120);
  const [seats, setSeats] = useState(service.capacity ?? 8);
  const add = useMutation({
    mutationFn: () => sellerBookingsApi.addSession(service.id, { start: lagosToIso(date, time), durationMinutes: length, capacity: seats }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: key }); setDate(''); toast.success('Date added. Customers can book a seat now.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add that date.')),
  });
  const cancel = useMutation({
    mutationFn: (id: number) => sellerBookingsApi.cancelSession(service.id, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(getApiError(e, 'We couldn’t remove that date.')),
  });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{service.name}: dates</DialogTitle>
          <DialogDescription>Customers book a seat on one of these dates.</DialogDescription>
        </DialogHeader>
        {isLoading ? <Skeleton className="h-24 rounded-xl" /> : data.length === 0 ? (
          <p className="text-sm text-(--d-muted)">No upcoming dates yet.</p>
        ) : (
          <ul className="divide-y divide-(--d-line) rounded-xl border border-(--d-line)">
            {data.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="flex-1">
                  <span className="block font-medium text-(--d-ink)">{formatDay(c.start)}</span>
                  <span className="block text-(--d-muted)">{formatTime(c.start)} – {formatTime(c.end)} · {c.capacity - c.seatsLeft} of {c.capacity} booked</span>
                </span>
                <button type="button" aria-label="Remove this date" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-red-50"
                  onClick={() => { if (window.confirm(c.seatsLeft < c.capacity ? 'Some seats are booked. Remove the date anyway? Contact those customers first.' : 'Remove this date?')) cancel.mutate(c.id); }}>
                  <Trash2 className="h-4 w-4 text-red-700" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid grid-cols-2 gap-2 border-t border-(--d-line) pt-4">
          <label className="space-y-1 text-xs font-medium text-(--d-ink)">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
          <label className="space-y-1 text-xs font-medium text-(--d-ink)">Starts<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
          <label className="space-y-1 text-xs font-medium text-(--d-ink)">Length (minutes)<input type="number" min={15} value={length} onChange={(e) => setLength(Number(e.target.value))} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
          <label className="space-y-1 text-xs font-medium text-(--d-ink)">Seats<input type="number" min={1} value={seats} onChange={(e) => setSeats(Number(e.target.value))} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
        </div>
        <button type="button" disabled={!date || add.isPending} onClick={() => add.mutate()}
          className="h-11 rounded-xl bg-(--d-strong) text-sm font-semibold text-white disabled:opacity-50">
          {add.isPending ? 'Adding…' : 'Add this date'}
        </button>
      </DialogContent>
    </Dialog>
  );
}
