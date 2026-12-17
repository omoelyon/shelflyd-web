'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Calendar, Check, ChevronLeft, ChevronRight, Clock, Lock, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import {
  bookingsApi, formatDay, formatDuration, formatShortDay, formatTime, LOCATION_LABEL, payNow as payNowFor,
  type BookableService, type ServiceOption,
} from '@/lib/api/bookings';
import { paymentsApi } from '@/lib/api/payments';
import { formatMoney } from '@/lib/money';
import { canOptimizeImage } from '@/lib/image';
import { cn, getApiError } from '@/lib/utils';
import { loginHref } from '@/lib/auth-redirect';
import { useAuthStore } from '@/stores/auth.store';
import { Skeleton } from '@/components/ui/skeleton';
import { SfLink } from '../sf-link';
import { useStorefront } from '../storefront-context';
import { useStoreServices } from './use-store-services';

type Step = 'choose' | 'time' | 'details';

const TZ = 'Africa/Lagos';
/** Today's date in Lagos, as YYYY-MM-DD. */
const lagosToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const addDays = (ymd: string, n: number) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const lagosHour = (iso: string) => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: TZ }).format(new Date(iso)));

interface Draft {
  optionId?: number;
  addonIds?: number[];
  time?: string;
  sessionId?: number;
  name?: string;
  phone?: string;
  address?: string;
  note?: string;
  answers?: string[];
  payInFull?: boolean;
}

const draftKey = (slug: string, id: number) => `sf-booking:${slug}:${id}`;

/** A time chosen before arriving (the assistant's time chips), checked against the service; {} when there's none. */
function pickedInLink(service: BookableService): Draft {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const session = Number(params.get('session'));
  if (service.kind === 'CLASS' && Number.isInteger(session) && session > 0) return { sessionId: session, time: undefined };
  const at = params.get('at');
  const option = Number(params.get('option'));
  if (service.kind !== 'CLASS' && at && !Number.isNaN(Date.parse(at)) && service.options.some((o) => o.id === option)) {
    return { optionId: option, addonIds: [], time: at }; // kept exactly as the slots API wrote it, so it matches the time list
  }
  return {};
}

/**
 * Booking a service, in three steps on one page so nothing chosen is lost going back: who and what (artist or
 * option, extras), when (open times, or a class date), then details and paying. The running price and length stay
 * in a bar at the bottom. A customer who has to sign in first comes back to exactly where they were.
 */
export default function BookingFlow({ serviceId }: { serviceId: number }) {
  const { slug, info, preview } = useStorefront();
  const { services, isLoading } = useStoreServices();
  const service = services.find((s) => s.id === serviceId);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-10">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    );
  }
  if (!service || info?.features?.SERVICE_BOOKINGS !== true) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">This service isn&apos;t available</h1>
        <p className="mt-2 text-muted-foreground">It may have been removed. Have a look at what else the store offers.</p>
        <SfLink href={`/storefront/${slug}`} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
          Back to the store
        </SfLink>
      </div>
    );
  }
  return <Flow key={service.id} service={service} preview={preview} />;
}

function Flow({ service, preview }: { service: BookableService; preview: boolean }) {
  const { slug } = useStorefront();
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const isClass = service.kind === 'CLASS';
  const needsChoice = !isClass && (service.options.length > 1 || service.addons.length > 0);

  // Restore what the customer had filled in before signing in (kept for this tab only), and take a time picked in
  // the store's assistant (?option=…&at=… or ?session=…) as already chosen.
  const [draft, setDraft] = useState<Draft>(() => {
    let saved: Draft = {};
    try {
      const raw = typeof window === 'undefined' ? null : sessionStorage.getItem(draftKey(slug, service.id));
      saved = raw ? (JSON.parse(raw) as Draft) : {};
    } catch {
      saved = {};
    }
    return { ...saved, ...pickedInLink(service) };
  });
  useEffect(() => {
    // The picked time now lives in the draft: drop it from the address so going back or reloading doesn't re-apply it.
    const url = new URL(window.location.href);
    if (url.searchParams.has('at') || url.searchParams.has('session') || url.searchParams.has('option')) {
      ['at', 'session', 'option'].forEach((k) => url.searchParams.delete(k));
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  }, []);
  const update = (patch: Draft) => setDraft((d) => ({ ...d, ...patch }));
  useEffect(() => {
    try {
      sessionStorage.setItem(draftKey(slug, service.id), JSON.stringify(draft));
    } catch {
      // storage blocked: the draft only lives on this page
    }
  }, [draft, slug, service.id]);

  const [step, setStep] = useState<Step>(() => (draft.time || draft.sessionId ? 'details' : needsChoice ? 'choose' : 'time'));
  const option: ServiceOption = service.options.find((o) => o.id === draft.optionId) ?? service.options[0];
  const addonIds = draft.addonIds ?? [];
  const chosenAddons = service.addons.filter((a) => addonIds.includes(a.id));
  const total = option.price + chosenAddons.reduce((s, a) => s + a.price, 0);
  const minutes = option.durationMinutes + chosenAddons.reduce((s, a) => s + a.durationMinutes, 0);
  const steps: Step[] = needsChoice ? ['choose', 'time', 'details'] : ['time', 'details'];
  const stepIndex = steps.indexOf(step);

  const back = () => {
    if (stepIndex > 0) setStep(steps[stepIndex - 1]);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-36 pt-4 sm:pt-8">
      <div className="flex items-center gap-2">
        {stepIndex > 0 ? (
          <button type="button" onClick={back} aria-label="Back" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </button>
        ) : (
          <SfLink href={`/storefront/${slug}`} aria-label="Back to the store" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-muted">
            <ArrowLeft className="h-5 w-5" />
          </SfLink>
        )}
        <span className="text-sm text-muted-foreground">Step {stepIndex + 1} of {steps.length}</span>
      </div>

      {step === 'choose' && (
        <ChooseStep service={service} optionId={option.id} addonIds={addonIds}
          onOption={(id) => update({ optionId: id, time: undefined })}
          onAddons={(ids) => update({ addonIds: ids, time: undefined })} />
      )}
      {step === 'time' && (isClass
        ? <ClassStep service={service} sessionId={draft.sessionId} onPick={(id) => update({ sessionId: id })} />
        : <TimeStep service={service} option={option} addonIds={addonIds} minutes={minutes} time={draft.time} onPick={(t) => update({ time: t })} />)}
      {step === 'details' && (
        <DetailsStep service={service} option={option} chosenAddons={chosenAddons} total={total} minutes={minutes} draft={draft}
          update={update} userName={user ? [user.firstName, user.lastName].filter(Boolean).join(' ') : ''} userPhone={user?.phone ?? ''}
          onChangeTime={() => setStep('time')}
          onPay={async (body) => {
            if (preview) return;
            if (!isAuthenticated) {
              toast.message('Sign in to finish booking. Your choices are saved.');
              router.push(loginHref());
              return;
            }
            const result = await bookingsApi.book(slug, body);
            try {
              sessionStorage.removeItem(draftKey(slug, service.id));
            } catch {
              // nothing to clear
            }
            window.location.assign(result.url);
          }} />
      )}

      {step !== 'details' && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mx-auto flex max-w-2xl items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-lg font-bold tabular-nums">{formatMoney(total)}</div>
              <div className="truncate text-xs text-muted-foreground">
                {formatDuration(minutes)}{option.staffName ? ` with ${option.staffName}` : ''}
                {step === 'time' && draft.time ? ` · ${formatShortDay(draft.time)}, ${formatTime(draft.time)}` : ''}
              </div>
            </div>
            {step === 'choose' ? (
              <button type="button" onClick={() => setStep('time')}
                className="flex h-12 items-center gap-2 rounded-2xl bg-primary px-5 font-semibold text-primary-foreground">
                Choose a time <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button type="button" disabled={isClass ? !draft.sessionId : !draft.time} onClick={() => setStep('details')}
                className="flex h-12 items-center gap-2 rounded-2xl bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-40">
                Continue
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Step 1: who and what ───────────────────────────────────────────────────

function ChooseStep({ service, optionId, addonIds, onOption, onAddons }: {
  service: BookableService; optionId: number; addonIds: number[]; onOption: (id: number) => void; onAddons: (ids: number[]) => void;
}) {
  const photo = service.images[0];
  const byStaff = service.options.some((o) => o.staffName);
  return (
    <div className="mt-2 space-y-6">
      {photo && (
        <div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-muted">
          <Image src={photo} alt="" fill sizes="(min-width: 672px) 640px, 100vw" className="object-cover" unoptimized={!canOptimizeImage(photo)} priority />
        </div>
      )}
      <ServiceHeading service={service} />
      <section>
        <h2 className="mb-3 text-base font-semibold">{byStaff ? 'Who would you like?' : 'Choose an option'}</h2>
        <div className="space-y-2" role="radiogroup">
          {service.options.map((o) => {
            const on = o.id === optionId;
            return (
              <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onOption(o.id)}
                className={cn('flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors',
                  on ? 'border-primary bg-[color:var(--sf-accent-soft,#f1f5f9)] ring-1 ring-primary' : 'border-border hover:border-muted-foreground')}>
                {o.staffName && (
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                    on ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground')}>
                    {o.staffName.trim().charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{o.staffName ?? o.name}</span>
                  <span className="block text-sm text-muted-foreground">
                    {[o.staffRole, formatDuration(o.durationMinutes)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="font-bold tabular-nums">{formatMoney(o.price)}</span>
              </button>
            );
          })}
        </div>
      </section>
      {service.addons.length > 0 && (
        <section>
          <h2 className="mb-2 text-base font-semibold">Add extras <span className="text-sm font-normal text-muted-foreground">optional</span></h2>
          <div className="divide-y divide-border/70 rounded-2xl border border-border/70">
            {service.addons.map((a) => {
              const on = addonIds.includes(a.id);
              return (
                <button key={a.id} type="button" role="checkbox" aria-checked={on}
                  onClick={() => onAddons(on ? addonIds.filter((x) => x !== a.id) : [...addonIds, a.id])}
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-3 text-left">
                  <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/50')}>
                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  <span className="flex-1 text-sm">
                    {a.name}{a.durationMinutes > 0 && <span className="text-muted-foreground"> · +{formatDuration(a.durationMinutes)}</span>}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">+{formatMoney(a.price)}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function ServiceHeading({ service }: { service: BookableService }) {
  return (
    <div>
      {service.group && <div className="text-xs font-semibold text-primary">{service.group}</div>}
      <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{service.name}</h1>
      {service.description && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{service.description}</p>}
      <div className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4" aria-hidden="true" /> {LOCATION_LABEL[service.locationMode]}
      </div>
    </div>
  );
}

// ─── Step 2: when ───────────────────────────────────────────────────────────

function TimeStep({ service, option, addonIds, minutes, time, onPick }: {
  service: BookableService; option: ServiceOption; addonIds: number[]; minutes: number; time?: string; onPick: (t: string) => void;
}) {
  const { slug } = useStorefront();
  const [weekStart, setWeekStart] = useState(lagosToday);
  const [day, setDay] = useState<string | null>(time ? new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(time)) : null);
  const { data, isLoading } = useQuery({
    queryKey: ['storefront-live', slug, 'slots', service.id, option.id, addonIds.join(','), weekStart],
    queryFn: () => bookingsApi.slots(slug, service.id, option.id, addonIds, weekStart, 7),
    staleTime: 20_000,
  });
  const days = useMemo(() => data?.days ?? [], [data]);
  // Open on the chosen day, else the first day with times.
  const selected = days.find((d) => d.date === day) ?? days.find((d) => d.times.length > 0) ?? days[0];
  const groups = useMemo(() => {
    const out: { name: string; times: string[] }[] = [
      { name: 'Morning', times: [] }, { name: 'Afternoon', times: [] }, { name: 'Evening', times: [] },
    ];
    for (const t of selected?.times ?? []) {
      const h = lagosHour(t);
      out[h < 12 ? 0 : h < 17 ? 1 : 2].times.push(t);
    }
    return out.filter((g) => g.times.length > 0);
  }, [selected]);
  const nextWithTimes = days.find((d) => d.date > (selected?.date ?? '') && d.times.length > 0);
  const today = lagosToday();

  return (
    <div className="mt-2 space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pick a time</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {service.name}{option.staffName ? ` with ${option.staffName}` : ''} · {formatDuration(minutes)}
        </p>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">
          {new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: TZ }).format(new Date(`${weekStart}T12:00:00Z`))}
        </h2>
        <div className="flex gap-1">
          <button type="button" aria-label="Earlier days" disabled={weekStart <= today} onClick={() => setWeekStart(addDays(weekStart, -7) < today ? today : addDays(weekStart, -7))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" aria-label="Later days" onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-20 rounded-2xl" />
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const on = d.date === selected?.date;
            const open = d.times.length > 0;
            const date = new Date(`${d.date}T12:00:00Z`);
            return (
              <button key={d.date} type="button" onClick={() => setDay(d.date)} aria-pressed={on}
                aria-label={`${formatDay(date.toISOString())}${open ? `, ${d.times.length} times` : ', no times'}`}
                className={cn('flex h-[72px] flex-col items-center justify-center gap-0.5 rounded-2xl border transition-colors',
                  on ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-muted-foreground',
                  !open && !on && 'text-muted-foreground')}>
                <span className="text-[11px] font-medium opacity-80">{new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(date)}</span>
                <span className="text-lg font-bold">{date.getUTCDate()}</span>
                <span className={cn('h-1.5 w-1.5 rounded-full', open ? (on ? 'bg-primary-foreground' : 'bg-primary') : 'bg-transparent')} />
              </button>
            );
          })}
        </div>
      )}

      {!isLoading && selected && (groups.length > 0 ? (
        <div className="space-y-4">
          {groups.map((g) => (
            <div key={g.name}>
              <div className="mb-2 text-xs font-semibold text-muted-foreground">{g.name}</div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {g.times.map((t) => {
                  const on = t === time;
                  return (
                    <button key={t} type="button" onClick={() => onPick(t)} aria-pressed={on}
                      className={cn('h-12 rounded-xl border text-sm font-semibold tabular-nums transition-colors',
                        on ? 'border-foreground bg-foreground text-background' : 'border-border hover:border-muted-foreground')}>
                      {formatTime(t)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="font-semibold">No times on {formatDay(new Date(`${selected.date}T12:00:00Z`).toISOString())}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {service.options.length > 1 ? 'Try another day, or go back and choose someone else.' : 'Try another day.'}
          </p>
          {nextWithTimes ? (
            <button type="button" onClick={() => setDay(nextWithTimes.date)}
              className="mt-4 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">
              Next opening: {formatShortDay(nextWithTimes.times[0])}, {formatTime(nextWithTimes.times[0])}
            </button>
          ) : (
            <button type="button" onClick={() => setWeekStart(addDays(weekStart, 7))}
              className="mt-4 rounded-full border border-border px-4 py-2.5 text-sm font-semibold">See next week</button>
          )}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">Only open times are shown. Times are Lagos time.</p>
    </div>
  );
}

function ClassStep({ service, sessionId, onPick }: { service: BookableService; sessionId?: number; onPick: (id: number) => void }) {
  const { slug } = useStorefront();
  const { data = [], isLoading } = useQuery({
    queryKey: ['storefront-live', slug, 'sessions', service.id],
    queryFn: () => bookingsApi.sessions(slug, service.id),
    staleTime: 20_000,
  });
  return (
    <div className="mt-2 space-y-5">
      <ServiceHeading service={service} />
      <h2 className="text-base font-semibold">Choose a date</h2>
      {isLoading ? <Skeleton className="h-32 rounded-2xl" /> : data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No dates are open yet. Check back soon.
        </div>
      ) : (
        <div className="space-y-2">
          {data.map((c) => {
            const on = c.id === sessionId;
            const full = c.seatsLeft === 0;
            return (
              <button key={c.id} type="button" disabled={full} onClick={() => onPick(c.id)} aria-pressed={on}
                className={cn('flex w-full items-center gap-3 rounded-2xl border p-4 text-left transition-colors disabled:opacity-50',
                  on ? 'border-primary bg-[color:var(--sf-accent-soft,#f1f5f9)] ring-1 ring-primary' : 'border-border hover:border-muted-foreground')}>
                <Calendar className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="flex-1">
                  <span className="block font-semibold">{formatDay(c.start)}</span>
                  <span className="block text-sm text-muted-foreground">{formatTime(c.start)} – {formatTime(c.end)}</span>
                </span>
                <span className={cn('text-xs font-semibold', full ? 'text-muted-foreground' : c.seatsLeft <= 3 ? 'text-amber-700' : 'text-muted-foreground')}>
                  {full ? 'Full' : `${c.seatsLeft} ${c.seatsLeft === 1 ? 'seat' : 'seats'} left`}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Step 3: details and pay ────────────────────────────────────────────────

function DetailsStep({ service, option, chosenAddons, total, minutes, draft, update, userName, userPhone, onChangeTime, onPay }: {
  service: BookableService; option: ServiceOption; chosenAddons: BookableService['addons']; total: number; minutes: number;
  draft: Draft; update: (d: Draft) => void; userName: string; userPhone: string; onChangeTime: () => void;
  onPay: (body: Parameters<typeof bookingsApi.book>[1]) => Promise<void>;
}) {
  const { slug, info } = useStorefront();
  const isClass = service.kind === 'CLASS';
  const { data: sessions = [] } = useQuery({
    queryKey: ['storefront-live', slug, 'sessions', service.id],
    queryFn: () => bookingsApi.sessions(slug, service.id),
    enabled: isClass,
  });
  const session = sessions.find((c) => c.id === draft.sessionId);
  const start = isClass ? session?.start : draft.time;
  const end = isClass ? session?.end : start ? new Date(new Date(start).getTime() + minutes * 60_000).toISOString() : undefined;
  const name = draft.name ?? userName;
  const phone = draft.phone ?? userPhone;
  const deposit = service.payment.plan === 'DEPOSIT';
  const payInFull = !!draft.payInFull && service.payment.allowPayInFull;
  const now = payNowFor(total, service.payment, payInFull);
  const later = total - now;
  const freeUntil = start ? new Date(new Date(start).getTime() - service.payment.cancelCutoffHours * 3_600_000).toISOString() : null;
  const { data: fee } = useQuery({
    queryKey: ['processing-fee', now, info?.id],
    queryFn: () => paymentsApi.getProcessingFee(now, now, info?.id),
    enabled: now > 0 && !!info?.id,
    staleTime: 60_000,
  });
  const cardFee = Number(fee?.processingFee ?? 0) + Number(fee?.serviceFee ?? 0);
  const [error, setError] = useState<string | null>(null);
  const [openedAt] = useState(() => new Date().toISOString());

  const pay = useMutation({
    mutationFn: () => {
      if (!name.trim()) throw new Error('Enter your name.');
      if (!phone.trim()) throw new Error('Enter a phone number the store can reach you on.');
      if (service.locationMode === 'AT_CUSTOMER' && !(draft.address ?? '').trim()) throw new Error('Enter the address where the service should happen.');
      return onPay({
        serviceId: service.id, optionId: option.id, addonIds: chosenAddons.map((a) => a.id),
        start: isClass ? undefined : draft.time, sessionId: isClass ? draft.sessionId : undefined,
        payInFull, name: name.trim(), phone: phone.trim(), address: draft.address?.trim() || undefined,
        note: draft.note?.trim() || undefined, answers: draft.answers,
      });
    },
    onError: (e) => setError(e instanceof Error && !('isAxiosError' in e) ? e.message : getApiError(e, 'We couldn’t start the booking. Please try again.')),
  });

  if (!start) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center">
        <p className="font-semibold">Choose a time first</p>
        <button type="button" onClick={onChangeTime} className="mt-3 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Pick a time</button>
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Confirm and pay</h1>

      <div className="space-y-2 rounded-2xl border border-border/70 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-semibold">{service.name}{option.staffName ? ` with ${option.staffName}` : option.name && service.options.length > 1 ? ` · ${option.name}` : ''}</div>
          <button type="button" onClick={onChangeTime} className="text-sm font-semibold text-primary">Change</button>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" aria-hidden="true" /> {formatDay(start)}, {formatTime(start)}{end ? ` – ${formatTime(end)}` : ''}
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" aria-hidden="true" /> {LOCATION_LABEL[service.locationMode]}
        </div>
        {chosenAddons.length > 0 && <div className="text-sm text-muted-foreground">Extras: {chosenAddons.map((a) => a.name).join(', ')}</div>}
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Your details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input value={name} onChange={(e) => update({ name: e.target.value })} autoComplete="name" className={inputClass} /></Field>
          <Field label="Phone (WhatsApp)"><input value={phone} onChange={(e) => update({ phone: e.target.value })} autoComplete="tel" inputMode="tel" className={inputClass} /></Field>
        </div>
        {service.locationMode === 'AT_CUSTOMER' && (
          <Field label="Address for the service">
            <input value={draft.address ?? ''} onChange={(e) => update({ address: e.target.value })} autoComplete="street-address"
              placeholder="House number, street, area" className={inputClass} />
          </Field>
        )}
        {service.questions.map((q, i) => (
          <Field key={q} label={q}>
            <input value={draft.answers?.[i] ?? ''} className={inputClass}
              onChange={(e) => { const a = [...(draft.answers ?? [])]; a[i] = e.target.value; update({ answers: a }); }} />
          </Field>
        ))}
        <Field label="Anything else? (optional)">
          <textarea rows={2} value={draft.note ?? ''} onChange={(e) => update({ note: e.target.value })} maxLength={1000}
            placeholder="The look you want, access notes, anything the store should know" className={cn(inputClass, 'h-auto py-2.5')} />
        </Field>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">Payment</h2>
        {deposit && service.payment.allowPayInFull && (
          <div className="grid gap-2" role="radiogroup" aria-label="How much to pay now">
            {[false, true].map((full) => {
              const on = payInFull === full;
              const amount = payNowFor(total, service.payment, full);
              return (
                <button key={String(full)} type="button" role="radio" aria-checked={on} onClick={() => update({ payInFull: full })}
                  className={cn('flex items-center gap-3 rounded-2xl border p-3.5 text-left',
                    on ? 'border-primary ring-1 ring-primary' : 'border-border')}>
                  <span className={cn('h-4 w-4 shrink-0 rounded-full border-2', on ? 'border-primary bg-primary shadow-[inset_0_0_0_3px_var(--background)]' : 'border-muted-foreground/50')} />
                  <span className="flex-1 text-sm">
                    <span className="block font-semibold">{full ? `Pay ${formatMoney(amount)} now` : `Pay ${formatMoney(amount)} deposit now`}</span>
                    <span className="block text-muted-foreground">{full ? 'Nothing to pay on the day' : `${formatMoney(total - amount)} at your appointment`}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <div className="space-y-1.5 rounded-2xl bg-muted/50 p-4 text-sm">
          <Row label={service.name} value={formatMoney(option.price)} />
          {chosenAddons.map((a) => <Row key={a.id} label={a.name} value={formatMoney(a.price)} />)}
          {later > 0 ? (
            <>
              <div className="border-t border-border/70 pt-2"><Row label="Deposit to pay now" value={formatMoney(now)} strong /></div>
              <Row label="To pay at your appointment" value={formatMoney(later)} muted />
            </>
          ) : (
            <div className="border-t border-border/70 pt-2"><Row label="To pay now" value={formatMoney(now)} strong /></div>
          )}
          {cardFee > 0 && <Row label="Card and service fee" value={`+${formatMoney(cardFee)}`} muted />}
        </div>
        {freeUntil && (freeUntil > openedAt ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            Free to cancel or move until <span className="font-semibold text-foreground">{formatShortDay(freeUntil)}, {formatTime(freeUntil)}</span>.
            {' '}After that, {later > 0 ? 'the deposit is kept' : 'the payment is kept'}.
          </p>
        ) : (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
            This is less than {service.payment.cancelCutoffHours} hours away, so if you cancel, {later > 0 ? 'the deposit' : 'the payment'} isn&apos;t refunded.
          </p>
        ))}
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800">{error}</p>}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
        <div className="mx-auto max-w-2xl space-y-1.5">
          <button type="button" disabled={pay.isPending} onClick={() => { setError(null); pay.mutate(); }}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-base font-semibold text-primary-foreground disabled:opacity-60">
            <Lock className="h-4 w-4" aria-hidden="true" />
            {pay.isPending ? 'Holding your time…' : `Pay ${formatMoney(now + cardFee)}${later > 0 ? ' deposit' : ''}`}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <Clock className="h-3 w-3" aria-hidden="true" /> We hold your time for 15 minutes while you pay. Secured by Paystack.
          </p>
        </div>
      </div>
    </div>
  );
}

const inputClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-primary';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn('flex justify-between gap-3', muted && 'text-muted-foreground', strong && 'font-semibold')}>
      <span>{label}</span><span className="tabular-nums">{value}</span>
    </div>
  );
}
