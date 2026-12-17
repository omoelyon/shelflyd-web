'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CalendarClock, Check, ChevronLeft, ChevronRight, MessageCircle, Phone, UserX, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  DAY_KEYS, formatDay, formatShortDay, formatTime, lagosClock, lagosDate, lagosToIso, sellerBookingsApi,
  type BookingView, type TimeOffView,
} from '@/lib/api/bookings';
import { formatMoney } from '@/lib/money';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn, getApiError } from '@/lib/utils';

const HOUR_PX = 64;
const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Monday of the week a date falls in. */
const weekStart = (ymd: string) => {
  const dow = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  return addDays(ymd, -((dow + 6) % 7));
};
const minutesOf = (iso: string) => { const [h, m] = lagosClock(iso).split(':').map(Number); return h * 60 + m; };

const STATUS_STYLE: Record<string, string> = {
  CONFIRMED: 'bg-(--d-accent-soft) border-(--d-accent)/30 text-(--d-ink)',
  COMPLETED: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  NO_SHOW: 'bg-amber-50 border-amber-200 text-amber-900',
  CANCELLED: 'bg-(--d-surface-2) border-(--d-line) text-(--d-muted) line-through',
};
const STATUS_LABEL: Record<string, string> = { CONFIRMED: 'Booked', COMPLETED: 'Done', NO_SHOW: 'No-show', CANCELLED: 'Cancelled' };

/** The owner's day (or week) at a glance: what's next, who's where, what's still to collect, and quick actions. */
export default function BookingsCalendarPage() {
  const today = lagosDate(new Date());
  const [date, setDate] = useState(today);
  const [view, setView] = useState<'day' | 'week'>('day');
  const [open, setOpen] = useState<BookingView | null>(null);
  const [blocking, setBlocking] = useState(false);
  const from = view === 'day' ? date : weekStart(date);
  const to = addDays(from, view === 'day' ? 1 : 7);

  const { data: services, isLoading: servicesLoading } = useQuery({ queryKey: ['booking-services'], queryFn: sellerBookingsApi.services });
  const { data: staff = [] } = useQuery({ queryKey: ['booking-staff'], queryFn: sellerBookingsApi.staff });
  const { data: settings } = useQuery({ queryKey: ['booking-settings'], queryFn: sellerBookingsApi.settings });
  const { data: timeOff = [] } = useQuery({ queryKey: ['booking-time-off'], queryFn: sellerBookingsApi.timeOff });
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['booking-calendar', from, to],
    queryFn: () => sellerBookingsApi.calendar(lagosToIso(from, '00:00'), lagosToIso(to, '00:00')),
    refetchInterval: 60_000,
  });

  const live = bookings.filter((b) => b.status !== 'CANCELLED');
  const toCollect = bookings.filter((b) => b.status === 'CONFIRMED' && b.balanceDue > 0 && !b.balancePaidAt).reduce((s, b) => s + b.balanceDue, 0);

  if (!servicesLoading && services && services.length === 0) return <GetStarted />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Earlier" onClick={() => setDate(addDays(date, view === 'day' ? -1 : -7))} className="flex h-10 w-10 items-center justify-center rounded-lg border border-(--d-line) bg-(--d-surface)"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={() => setDate(today)} className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-3 text-sm font-medium">Today</button>
          <button type="button" aria-label="Later" onClick={() => setDate(addDays(date, view === 'day' ? 1 : 7))} className="flex h-10 w-10 items-center justify-center rounded-lg border border-(--d-line) bg-(--d-surface)"><ChevronRight className="h-4 w-4" /></button>
        </div>
        <h2 className="mr-auto text-lg font-semibold text-(--d-ink)">
          {view === 'day' ? `${date === today ? 'Today, ' : ''}${formatDay(lagosToIso(date, '12:00'))}` : `Week of ${formatShortDay(lagosToIso(from, '12:00'))}`}
        </h2>
        <div role="group" aria-label="View" className="flex rounded-xl bg-(--d-surface-2) p-1">
          {(['day', 'week'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
              className={cn('h-9 rounded-lg px-3 text-sm font-medium', view === v ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
              {v === 'day' ? 'Day' : 'Week'}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setBlocking(true)} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-(--d-line) bg-(--d-surface) px-3 text-sm font-medium">
          <Ban className="h-4 w-4" /> Block time
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label={view === 'day' ? 'Appointments' : 'Appointments this week'} value={String(live.length)} />
        <Stat label="To collect at appointments" value={formatMoney(toCollect)} />
        <Stat label="Cancelled" value={String(bookings.length - live.length)} className="hidden sm:block" />
      </div>

      {isLoading ? <Skeleton className="h-96 rounded-2xl" /> : view === 'day' ? (
        <DayView date={date} today={today} bookings={live} staff={staff} timeOff={timeOff} hoursKey={settings ? dayHours(settings.hours, date) : null} onOpen={setOpen} />
      ) : (
        <WeekView from={from} bookings={bookings} onOpen={setOpen} />
      )}

      {open && <BookingSheet booking={open} onClose={() => setOpen(null)} onChanged={(b) => setOpen(b)} />}
      {blocking && <BlockTime staff={staff} date={date} onClose={() => setBlocking(false)} />}
    </div>
  );
}

function dayHours(hours: { days: Record<string, { open: boolean; from: string; to: string }> }, date: string) {
  const key = DAY_KEYS[(new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7];
  return hours.days[key];
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={cn('rounded-2xl bg-(--d-surface) p-4 shadow-card-md', className)}>
      <div className="text-xs text-(--d-muted)">{label}</div>
      <div className="mt-1 text-xl font-bold tabular-nums text-(--d-ink)">{value}</div>
    </div>
  );
}

function DayView({ date, today, bookings, staff, timeOff, hoursKey, onOpen }: {
  date: string; today: string; bookings: BookingView[]; staff: { id: number; name: string; role: string | null }[];
  timeOff: TimeOffView[]; hoursKey: { open: boolean; from: string; to: string } | null | undefined; onOpen: (b: BookingView) => void;
}) {
  const columns = useMemo(() => {
    const cols: { id: number | null; name: string; role: string | null }[] = staff.map((m) => ({ id: m.id, name: m.name, role: m.role }));
    if (cols.length === 0 || bookings.some((b) => b.staffId == null)) cols.push({ id: null, name: staff.length ? 'Store calendar' : 'Appointments', role: null });
    return cols;
  }, [staff, bookings]);
  // Show the opening hours, widened to fit any booking outside them.
  const openMin = hoursKey?.open ? Number(hoursKey.from.slice(0, 2)) * 60 : 9 * 60;
  const closeMin = hoursKey?.open ? Number(hoursKey.to.slice(0, 2)) * 60 + (Number(hoursKey.to.slice(3)) > 0 ? 60 : 0) : 18 * 60;
  const startMin = Math.min(openMin, ...bookings.map((b) => Math.floor(minutesOf(b.start) / 60) * 60));
  const endMin = Math.max(closeMin, ...bookings.map((b) => Math.ceil((minutesOf(b.start) + b.durationMinutes) / 60) * 60));
  const hours = Array.from({ length: Math.max(1, (endMin - startMin) / 60) }, (_, i) => startMin / 60 + i);
  const [nowMs] = useState(() => Date.now());
  const next = date === today ? bookings.filter((b) => b.status === 'CONFIRMED' && new Date(b.end).getTime() > nowMs).sort((a, b) => a.start.localeCompare(b.start))[0] : undefined;
  const dayStart = lagosToIso(date, '00:00');
  const dayEnd = lagosToIso(addDays(date, 1), '00:00');
  const ms = (iso: string) => new Date(iso).getTime();
  const blocks = timeOff.filter((t) => ms(t.start) < ms(dayEnd) && ms(t.end) > ms(dayStart));

  return (
    <div className="flex flex-wrap items-start gap-4">
      {next && (
        <button type="button" onClick={() => onOpen(next)} className="w-full rounded-2xl border-2 border-(--d-accent) bg-(--d-surface) p-4 text-left shadow-card-md lg:w-72">
          <div className="text-xs font-bold text-(--d-accent)">Next up · {formatTime(next.start)}</div>
          <div className="mt-1 text-lg font-bold text-(--d-ink)">{next.customerName}</div>
          <div className="text-sm text-(--d-muted)">{next.serviceName}{next.staffName ? ` with ${next.staffName}` : ''}</div>
          {next.balanceDue > 0 && !next.balancePaidAt && (
            <div className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">Deposit paid · <b>{formatMoney(next.balanceDue)} due</b></div>
          )}
          {next.note && <div className="mt-2 line-clamp-2 text-xs text-(--d-muted)">&ldquo;{next.note}&rdquo;</div>}
        </button>
      )}
      <div className="min-w-0 flex-[999_1_480px] overflow-x-auto rounded-2xl bg-(--d-surface) p-3 shadow-card-md">
        {hoursKey && !hoursKey.open && bookings.length === 0 && <p className="mb-2 text-sm text-(--d-muted)">You&apos;re closed this day.</p>}
        <div className="grid gap-x-2" style={{ gridTemplateColumns: `44px repeat(${columns.length}, minmax(150px, 1fr))`, minWidth: 44 + columns.length * 158 }}>
          <div />
          {columns.map((c) => (
            <div key={c.id ?? 'store'} className="truncate pb-2 text-sm font-semibold text-(--d-ink)">
              {c.name}{c.role && <span className="ml-1 font-normal text-(--d-muted)">{c.role}</span>}
            </div>
          ))}
          <div>{hours.map((h) => <div key={h} style={{ height: HOUR_PX }} className="text-[11px] text-(--d-faint)">{h % 12 || 12}{h < 12 ? 'am' : 'pm'}</div>)}</div>
          {columns.map((c) => (
            <div key={c.id ?? 'store'} className="relative border-l border-(--d-line)"
              style={{ height: hours.length * HOUR_PX, backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR_PX - 1}px, var(--d-line) ${HOUR_PX - 1}px ${HOUR_PX}px)` }}>
              {blocks.filter((t) => t.staffId == null || t.staffId === c.id).map((t) => {
                const s = Math.max(ms(t.start), ms(dayStart)), e = Math.min(ms(t.end), ms(dayEnd));
                const top = ((minutesOf(new Date(s).toISOString()) - startMin) / 60) * HOUR_PX;
                const height = Math.max(20, ((e - s) / 3_600_000) * HOUR_PX);
                return (
                  <div key={t.id} className="absolute inset-x-1 rounded-lg bg-[repeating-linear-gradient(135deg,var(--d-surface-2)_0_8px,transparent_8px_16px)] px-2 py-1 text-[11px] text-(--d-muted) ring-1 ring-(--d-line)"
                    style={{ top: Math.max(0, top), height }}>
                    Blocked{t.reason ? ` · ${t.reason}` : ''}
                  </div>
                );
              })}
              {bookings.filter((b) => (b.staffId ?? null) === c.id || (c.id === null && b.staffId != null && !columns.some((x) => x.id === b.staffId))).map((b) => {
                const top = ((minutesOf(b.start) - startMin) / 60) * HOUR_PX;
                const height = Math.max(28, (b.durationMinutes / 60) * HOUR_PX - 4);
                return (
                  <button key={b.id} type="button" onClick={() => onOpen(b)}
                    className={cn('absolute inset-x-1 overflow-hidden rounded-lg border px-2 py-1 text-left text-xs', STATUS_STYLE[b.status])}
                    style={{ top, height }}>
                    <span className="block truncate font-semibold">{formatTime(b.start)} {b.customerName}</span>
                    <span className="block truncate">{b.serviceName}</span>
                    {height > 56 && <span className="block truncate">{b.balanceDue > 0 && !b.balancePaidAt ? `${formatMoney(b.balanceDue)} due` : 'Paid'}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WeekView({ from, bookings, onOpen }: { from: string; bookings: BookingView[]; onOpen: (b: BookingView) => void }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return (
    <div className="space-y-3">
      {days.map((d) => {
        const list = bookings.filter((b) => lagosDate(b.start) === d);
        return (
          <section key={d} className="rounded-2xl bg-(--d-surface) shadow-card-md">
            <h3 className="border-b border-(--d-line) px-4 py-2.5 text-sm font-semibold text-(--d-ink)">
              {formatDay(lagosToIso(d, '12:00'))} <span className="font-normal text-(--d-muted)">· {list.filter((b) => b.status !== 'CANCELLED').length} booked</span>
            </h3>
            {list.length === 0 ? <p className="px-4 py-3 text-sm text-(--d-muted)">Nothing booked.</p> : (
              <ul className="divide-y divide-(--d-line)">
                {list.map((b) => (
                  <li key={b.id}>
                    <button type="button" onClick={() => onOpen(b)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-(--d-surface-2)">
                      <span className="w-16 shrink-0 text-sm font-semibold tabular-nums text-(--d-ink)">{formatTime(b.start)}</span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate font-medium text-(--d-ink)', b.status === 'CANCELLED' && 'line-through text-(--d-muted)')}>{b.customerName}</span>
                        <span className="block truncate text-sm text-(--d-muted)">{b.serviceName}{b.staffName ? ` · ${b.staffName}` : ''}</span>
                      </span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', b.status === 'CONFIRMED' && b.balanceDue > 0 && !b.balancePaidAt ? 'bg-amber-50 text-amber-900' : 'bg-(--d-surface-2) text-(--d-muted)')}>
                        {b.status === 'CONFIRMED' && b.balanceDue > 0 && !b.balancePaidAt ? `${formatMoney(b.balanceDue)} due` : STATUS_LABEL[b.status]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function BookingSheet({ booking: b, onClose, onChanged }: { booking: BookingView; onClose: () => void; onChanged: (b: BookingView) => void }) {
  const qc = useQueryClient();
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [newDate, setNewDate] = useState(lagosDate(b.start));
  const [newTime, setNewTime] = useState(lagosClock(b.start));
  const [reason, setReason] = useState('');
  const act = useMutation({
    mutationFn: (fn: () => Promise<BookingView>) => fn(),
    onSuccess: (next) => { qc.invalidateQueries({ queryKey: ['booking-calendar'] }); onChanged(next); setMoving(false); setCancelling(false); },
    onError: (e) => toast.error(getApiError(e, 'That didn’t work. Try again.')),
  });
  const phone = (b.customerPhone ?? '').replace(/\D/g, '');
  const intl = phone.startsWith('0') ? `234${phone.slice(1)}` : phone;
  const upcoming = b.status === 'CONFIRMED';

  return (
    <Sheet open onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{b.customerName}</SheetTitle>
          <SheetDescription>{b.serviceName}{b.staffName ? ` with ${b.staffName}` : b.optionName ? ` · ${b.optionName}` : ''} · {b.code}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-6">
          <div className="rounded-xl bg-(--d-surface-2) p-3 text-sm">
            <div className="font-semibold text-(--d-ink)">{formatDay(b.start)}</div>
            <div className="text-(--d-muted)">{formatTime(b.start)} – {formatTime(b.end)} · {STATUS_LABEL[b.status]}</div>
            {b.address && <div className="mt-1 text-(--d-ink)">At: {b.address}</div>}
          </div>
          {phone && (
            <div className="grid grid-cols-2 gap-2">
              <a href={`tel:${b.customerPhone}`} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-(--d-line) text-sm font-semibold"><Phone className="h-4 w-4" /> Call</a>
              <a href={`https://wa.me/${intl}`} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-(--d-line) text-sm font-semibold"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
            </div>
          )}
          <div className="space-y-1.5 text-sm">
            <Line label="Total" value={formatMoney(b.total)} />
            <Line label="Paid online" value={formatMoney(b.paidOnline)} />
            {b.balanceDue > 0 && <Line label="At the appointment" value={b.balancePaidAt ? 'Received' : formatMoney(b.balanceDue)} strong={!b.balancePaidAt} />}
            {b.addons.length > 0 && <Line label="Extras" value={b.addons.map((a) => a.name).join(', ')} />}
            {b.refundStatus && <Line label="Refund" value={b.refundStatus === 'REQUESTED' ? `${formatMoney(b.refundAmount ?? 0)} sent back` : 'Needs attention: refund it yourself'} />}
          </div>
          {(b.note || b.answers.length > 0) && (
            <div className="space-y-2 rounded-xl border border-(--d-line) p-3 text-sm">
              {b.answers.map((a) => <div key={a.question}><div className="text-xs text-(--d-muted)">{a.question}</div><div className="text-(--d-ink)">{a.answer}</div></div>)}
              {b.note && <div><div className="text-xs text-(--d-muted)">Note</div><div className="whitespace-pre-line text-(--d-ink)">{b.note}</div></div>}
            </div>
          )}

          {upcoming && (
            <div className="space-y-2">
              {b.balanceDue > 0 && !b.balancePaidAt && (
                <button type="button" disabled={act.isPending} onClick={() => act.mutate(() => sellerBookingsApi.balanceReceived(b.id))}
                  className="h-12 w-full rounded-xl bg-(--d-strong) text-sm font-semibold text-white disabled:opacity-60">
                  {formatMoney(b.balanceDue)} received
                </button>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={act.isPending} onClick={() => act.mutate(() => sellerBookingsApi.complete(b.id))}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-(--d-line) text-sm font-semibold"><Check className="h-4 w-4" /> Done</button>
                <button type="button" disabled={act.isPending} onClick={() => act.mutate(() => sellerBookingsApi.noShow(b.id))}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-(--d-line) text-sm font-semibold"><UserX className="h-4 w-4" /> No-show</button>
                <button type="button" onClick={() => setMoving((m) => !m)}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-(--d-line) text-sm font-semibold"><CalendarClock className="h-4 w-4" /> Move</button>
                <button type="button" onClick={() => setCancelling((c) => !c)}
                  className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-red-200 text-sm font-semibold text-red-700"><X className="h-4 w-4" /> Cancel</button>
              </div>
              {moving && (
                <div className="space-y-2 rounded-xl border border-(--d-line) p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" aria-label="New date" />
                    <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="h-10 rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" aria-label="New time" />
                  </div>
                  <p className="text-xs text-(--d-muted)">You can move it outside your usual hours. It can&apos;t overlap another booking. The customer gets an email.</p>
                  <button type="button" disabled={act.isPending} onClick={() => act.mutate(() => sellerBookingsApi.reschedule(b.id, lagosToIso(newDate, newTime)))}
                    className="h-11 w-full rounded-xl bg-(--d-strong) text-sm font-semibold text-white disabled:opacity-60">Move booking</button>
                </div>
              )}
              {cancelling && (
                <div className="space-y-2 rounded-xl border border-red-200 p-3">
                  <p className="text-sm text-(--d-ink)">{b.paidOnline > 0 ? `${b.customerName.split(' ')[0]} gets their ${formatMoney(b.paidOnline)} back in full, and an email.` : 'The customer gets an email.'}</p>
                  <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Reason (optional, shared with the customer)"
                    className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-3 text-sm" />
                  <button type="button" disabled={act.isPending} onClick={() => act.mutate(() => sellerBookingsApi.cancel(b.id, reason))}
                    className="h-11 w-full rounded-xl bg-red-700 text-sm font-semibold text-white disabled:opacity-60">
                    {b.paidOnline > 0 ? `Cancel and refund ${formatMoney(b.paidOnline)}` : 'Cancel booking'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex justify-between gap-3"><span className="text-(--d-muted)">{label}</span><span className={cn('text-right text-(--d-ink)', strong && 'font-semibold')}>{value}</span></div>;
}

function BlockTime({ staff, date, onClose }: { staff: { id: number; name: string }[]; date: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [who, setWho] = useState<string>('');
  const [day, setDay] = useState(date);
  const [allDay, setAllDay] = useState(false);
  const [from, setFrom] = useState('13:00');
  const [to, setTo] = useState('14:00');
  const [reason, setReason] = useState('');
  const save = useMutation({
    mutationFn: () => sellerBookingsApi.addTimeOff({
      staffId: who ? Number(who) : null,
      start: lagosToIso(day, allDay ? '00:00' : from),
      end: allDay ? lagosToIso(addDays(day, 1), '00:00') : lagosToIso(day, to),
      reason: reason.trim() || undefined,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['booking-time-off'] }); toast.success('Blocked. Customers can’t book that time.'); onClose(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t block that time.')),
  });
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Block time</DialogTitle>
          <DialogDescription>A break, a day off or a holiday. Bookings already in that time stay: move or cancel them.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {staff.length > 0 && (
            <label className="block space-y-1.5 text-sm font-medium text-(--d-ink)">Who
              <select value={who} onChange={(e) => setWho(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm">
                <option value="">The whole store</option>
                {staff.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </label>
          )}
          <label className="block space-y-1.5 text-sm font-medium text-(--d-ink)">Day
            <input type="date" value={day} onChange={(e) => setDay(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm text-(--d-ink)"><input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} /> All day</label>
          {!allDay && (
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs font-medium text-(--d-ink)">From<input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
              <label className="space-y-1 text-xs font-medium text-(--d-ink)">To<input type="time" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-2 text-sm" /></label>
            </div>
          )}
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={120} placeholder="Reason (only you see it): lunch, holiday…"
            className="h-10 w-full rounded-lg border border-(--d-line) bg-(--d-surface) px-3 text-sm" />
        </div>
        <button type="button" disabled={save.isPending} onClick={() => save.mutate()} className="h-11 rounded-xl bg-(--d-strong) text-sm font-semibold text-white disabled:opacity-60">
          {save.isPending ? 'Blocking…' : 'Block this time'}
        </button>
      </DialogContent>
    </Dialog>
  );
}

function GetStarted() {
  const steps = [
    { href: '/dashboard/bookings/settings', title: 'Set your opening hours and rules', text: 'When customers can book, and whether they pay in full or a deposit.' },
    { href: '/dashboard/bookings/team', title: 'Add your team (optional)', text: 'If customers choose who does their service.' },
    { href: '/dashboard/bookings/services', title: 'Add your first service', text: 'Its price and length. It shows on your store straight away.' },
  ];
  return (
    <div className="max-w-2xl space-y-3">
      <h2 className="text-lg font-semibold text-(--d-ink)">Get set up in three steps</h2>
      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href} className="flex items-start gap-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md hover:bg-(--d-surface-2)">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-(--d-accent-soft) text-sm font-bold text-(--d-accent)">{i + 1}</span>
              <span><span className="block font-semibold text-(--d-ink)">{s.title}</span><span className="block text-sm text-(--d-muted)">{s.text}</span></span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
