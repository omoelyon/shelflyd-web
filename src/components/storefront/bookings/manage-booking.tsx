'use client';

import { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Check, ChevronLeft, ChevronRight, MapPin, Navigation, X } from 'lucide-react';
import { toast } from 'sonner';
import { bookingsApi, formatDay, formatShortDay, formatTime, type CustomerBooking } from '@/lib/api/bookings';
import { formatMoney } from '@/lib/money';
import { cn, getApiError } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';

const TZ = 'Africa/Lagos';
const lagosToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export default function ManageBooking({ token }: { token: string }) {
  return (
    <Suspense fallback={<Loading />}>
      <Manage token={token} />
    </Suspense>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 py-10">
      <Skeleton className="mx-auto h-16 w-16 rounded-full" />
      <Skeleton className="h-56 rounded-3xl" />
    </div>
  );
}

/**
 * A customer's booking: right after paying ("You're booked") or from the email's "change or cancel" link, with no
 * sign-in. Shows when and where, what's paid and what's left, and lets them add it to their calendar, move it or
 * cancel it within the store's rules.
 */
function Manage({ token }: { token: string }) {
  const { slug } = useStorefront();
  const justBooked = useSearchParams().get('new') === '1';
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['booking-manage', token],
    queryFn: () => bookingsApi.manage(token),
    retry: false,
  });
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // The time the page was opened, for "free to change until…" (a fresh look comes with every reload).
  const [openedAt] = useState(() => Date.now());

  if (isLoading) return <Loading />;
  if (isError || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">We couldn&apos;t find that booking</h1>
        <p className="mt-2 text-muted-foreground">The link may be incomplete. Open it again from your email.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Back to the store</SfLink>
      </div>
    );
  }

  const b = data.booking;
  const refresh = (next: CustomerBooking) => qc.setQueryData(['booking-manage', token], next);
  const upcoming = b.status === 'CONFIRMED' && new Date(b.start).getTime() > openedAt;
  const freeLeft = new Date(b.freeUntil).getTime() - openedAt;
  const where = b.locationMode === 'AT_CUSTOMER' ? b.address : b.locationMode === 'ONLINE' ? 'Online: the store sends you the link' : data.storeAddress;

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 pt-6 sm:pt-10">
      {justBooked && b.status === 'CONFIRMED' ? (
        <div className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground sf-pop">
            <Check className="h-8 w-8" strokeWidth={2.6} />
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">You&apos;re booked</h1>
          <p className="mt-1 text-sm text-muted-foreground">We&apos;ve emailed you the details{b.customerEmail ? ` at ${b.customerEmail}` : ''}.</p>
        </div>
      ) : (
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your booking</h1>
          <p className="mt-1 text-sm text-muted-foreground">With {data.storeName}</p>
        </div>
      )}

      {b.status === 'CANCELLED' && (
        <div role="status" className="mt-5 rounded-2xl bg-muted p-4 text-sm">
          <div className="font-semibold">This booking is cancelled</div>
          <div className="mt-1 text-muted-foreground">
            {b.cancelledBy === 'PROVIDER' ? `${data.storeName} cancelled it.` : b.cancelledBy === 'SYSTEM' ? (b.cancelReason ?? 'It couldn’t go ahead.') : 'You cancelled it.'}
            {b.refundStatus === 'REQUESTED' && b.refundAmount ? ` ${formatMoney(b.refundAmount)} is on its way back to you (banks usually take 3 to 10 working days).` : ''}
          </div>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-3xl bg-card shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-border/60">
        <div className="space-y-1 p-5">
          <div className="text-xs font-semibold text-primary">{formatDay(b.start)}</div>
          <div className="text-3xl font-bold tracking-tight">{formatTime(b.start)}</div>
          <div className="text-sm text-muted-foreground">
            {b.serviceName}{b.staffName ? ` with ${b.staffName}` : b.optionName ? ` · ${b.optionName}` : ''} · until {formatTime(b.end)}
          </div>
        </div>
        <div className="mx-4 border-t-2 border-dashed border-border/70" />
        <div className="space-y-3 p-5 text-sm">
          {where && (
            <div className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{b.locationMode === 'AT_BUSINESS' ? <>{data.storeName}<br /><span className="text-muted-foreground">{where}</span></> : where}</span>
            </div>
          )}
          <div className="flex gap-2.5"><span className="mt-0.5 h-4 w-4 shrink-0 text-center font-bold" aria-hidden="true">₦</span>
            <span>
              <span className="font-semibold">{b.balanceDue > 0 ? `${formatMoney(b.paidOnline)} deposit paid` : `${formatMoney(b.paidOnline)} paid`}</span>
              {b.balanceDue > 0 && <><br /><span className="text-muted-foreground">{b.balancePaidAt ? 'Balance paid' : `${formatMoney(b.balanceDue)} to pay at your appointment`}</span></>}
            </span>
          </div>
          {b.addons.length > 0 && <div className="text-muted-foreground">Extras: {b.addons.map((a) => a.name).join(', ')}</div>}
        </div>
        <div className="px-5 pb-4 text-xs text-muted-foreground">Booking {b.code}</div>
      </div>

      {upcoming && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => downloadIcs(data)}
            className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl bg-card text-xs font-semibold ring-1 ring-border/60 hover:bg-muted/40">
            <Calendar className="h-5 w-5" aria-hidden="true" /> Add to calendar
          </button>
          {where && b.locationMode !== 'ONLINE' ? (
            <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`} target="_blank" rel="noopener noreferrer"
              className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl bg-card text-xs font-semibold ring-1 ring-border/60 hover:bg-muted/40">
              <Navigation className="h-5 w-5" aria-hidden="true" /> Directions
            </a>
          ) : (
            <SfLink href={`/storefront/${slug}`} className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-2xl bg-card text-xs font-semibold ring-1 ring-border/60 hover:bg-muted/40">
              Back to the store
            </SfLink>
          )}
        </div>
      )}

      {upcoming && data.beforeYouCome && (
        <div className="mt-4 rounded-2xl bg-card p-4 text-sm ring-1 ring-border/60">
          <div className="font-semibold">Before you come</div>
          <p className="mt-1 whitespace-pre-line text-muted-foreground">{data.beforeYouCome}</p>
        </div>
      )}

      {upcoming && (
        <div className="mt-6 space-y-3">
          <div className={cn('rounded-2xl p-4 text-sm', freeLeft > 0 ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900')}>
            {freeLeft > 0 ? (
              <><b className="font-semibold">Free to change or cancel</b> until {formatShortDay(b.freeUntil)}, {formatTime(b.freeUntil)}.</>
            ) : (
              <><b className="font-semibold">It&apos;s past the free cancellation time.</b> You can still cancel, but {b.balanceDue > 0 ? 'the deposit' : 'the payment'} isn&apos;t refunded. To move it, contact the store.</>
            )}
          </div>
          {data.canChange && !moving && (
            <button type="button" onClick={() => setMoving(true)}
              className="flex min-h-14 w-full items-center justify-between rounded-2xl border border-border px-4 text-left font-semibold hover:bg-muted/40">
              Move to another time <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          )}
          {moving && <MovePicker token={token} onDone={(next) => { refresh(next); setMoving(false); toast.success('Moved. We’ve emailed you the new time.'); }} onCancel={() => setMoving(false)} />}
          {data.canCancel && (
            <button type="button" onClick={() => setCancelling(true)}
              className="flex min-h-14 w-full items-center justify-between rounded-2xl border border-border px-4 text-left font-semibold text-red-700 hover:bg-red-50">
              Cancel booking <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      <div className="mt-8 text-center">
        <SfLink href={`/storefront/${slug}`} className="text-sm font-semibold text-primary">Back to {data.storeName}</SfLink>
      </div>

      <CancelDialog open={cancelling} onOpenChange={setCancelling} token={token} data={data} freeNow={freeLeft > 0}
        onDone={(next) => { refresh(next); setCancelling(false); }} />
    </div>
  );
}

function MovePicker({ token, onDone, onCancel }: { token: string; onDone: (b: CustomerBooking) => void; onCancel: () => void }) {
  const [weekStart, setWeekStart] = useState(lagosToday);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['booking-manage-slots', token, weekStart],
    queryFn: () => bookingsApi.manageSlots(token, weekStart, 7),
  });
  const days = useMemo(() => data?.days ?? [], [data]);
  const selected = days.find((d) => d.date === day) ?? days.find((d) => d.times.length > 0) ?? days[0];
  const move = useMutation({
    mutationFn: () => bookingsApi.reschedule(token, time!),
    onSuccess: onDone,
    onError: (e) => toast.error(getApiError(e, 'That time isn’t free any more. Pick another.')),
  });
  const today = lagosToday();
  return (
    <div className="space-y-4 rounded-2xl border border-border p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Pick a new time</h2>
        <div className="flex gap-1">
          <button type="button" aria-label="Earlier days" disabled={weekStart <= today} onClick={() => setWeekStart(addDays(weekStart, -7) < today ? today : addDays(weekStart, -7))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Later days" onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      {isLoading ? <Skeleton className="h-20 rounded-2xl" /> : (
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const on = d.date === selected?.date;
            const date = new Date(`${d.date}T12:00:00Z`);
            return (
              <button key={d.date} type="button" onClick={() => { setDay(d.date); setTime(null); }} aria-pressed={on}
                className={cn('flex h-16 flex-col items-center justify-center rounded-xl border text-sm',
                  on ? 'border-primary bg-primary text-primary-foreground' : 'border-border', !d.times.length && !on && 'text-muted-foreground')}>
                <span className="text-[11px] opacity-80">{new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(date)}</span>
                <span className="font-bold">{date.getUTCDate()}</span>
              </button>
            );
          })}
        </div>
      )}
      {selected && (selected.times.length ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {selected.times.map((t) => (
            <button key={t} type="button" onClick={() => setTime(t)} aria-pressed={time === t}
              className={cn('h-11 rounded-xl border text-sm font-semibold tabular-nums', time === t ? 'border-foreground bg-foreground text-background' : 'border-border')}>
              {formatTime(t)}
            </button>
          ))}
        </div>
      ) : <p className="text-sm text-muted-foreground">No times that day. Try another.</p>)}
      <div className="flex gap-2">
        <button type="button" onClick={onCancel} className="h-12 flex-1 rounded-xl border border-border font-semibold">Keep current time</button>
        <button type="button" disabled={!time || move.isPending} onClick={() => move.mutate()}
          className="h-12 flex-1 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-40">
          {move.isPending ? 'Moving…' : time ? `Move to ${formatTime(time)}` : 'Choose a time'}
        </button>
      </div>
    </div>
  );
}

function CancelDialog({ open, onOpenChange, token, data, freeNow, onDone }: {
  open: boolean; onOpenChange: (o: boolean) => void; token: string; data: CustomerBooking; freeNow: boolean; onDone: (b: CustomerBooking) => void;
}) {
  const [reason, setReason] = useState('');
  const b = data.booking;
  const cancel = useMutation({
    mutationFn: () => bookingsApi.cancel(token, reason),
    onSuccess: (next) => { onDone(next); toast.success(freeNow ? 'Cancelled. Your refund is on its way.' : 'Cancelled.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t cancel it. Please try again.')),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {formatShortDay(b.start)}&apos;s booking?</DialogTitle>
          <DialogDescription>
            {freeNow
              ? `You'll get your ${formatMoney(b.paidOnline)} back to the card or account you paid with. Banks usually take 3 to 10 working days to show it.`
              : `It's past the free cancellation time, so the ${formatMoney(b.paidOnline)} paid isn't refunded.`}
          </DialogDescription>
        </DialogHeader>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Tell {data.storeName} why (optional)</span>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="Plans changed"
            className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm" />
        </label>
        <div className="flex flex-col gap-2 pt-1">
          <button type="button" disabled={cancel.isPending} onClick={() => cancel.mutate()}
            className="h-12 rounded-xl bg-red-700 font-semibold text-white disabled:opacity-60">
            {cancel.isPending ? 'Cancelling…' : freeNow ? `Cancel and refund ${formatMoney(b.paidOnline)}` : 'Cancel booking'}
          </button>
          <button type="button" onClick={() => onOpenChange(false)} className="h-11 rounded-xl font-semibold">Keep my booking</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A calendar file (.ics) for the booking, made in the browser: works with Google, Apple and Outlook calendars. */
function downloadIcs(data: CustomerBooking) {
  const b = data.booking;
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');
  const where = b.locationMode === 'AT_CUSTOMER' ? b.address : data.storeAddress;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Shelflyd//Bookings//EN', 'BEGIN:VEVENT',
    `UID:${b.code}@shelflyd`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(b.start)}`, `DTEND:${stamp(b.end)}`,
    `SUMMARY:${esc(`${b.serviceName} · ${data.storeName}`)}`,
    ...(where ? [`LOCATION:${esc(where)}`] : []),
    `DESCRIPTION:${esc(`Booking ${b.code}${b.balanceDue > 0 && !b.balancePaidAt ? `. ${formatMoney(b.balanceDue)} to pay at the appointment.` : ''}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ];
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${b.code}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
