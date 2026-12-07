'use client';

import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { eventsApi, type EventDay, type OrganiserEvent } from '@/lib/api/events';
import { uploadsApi } from '@/lib/api/uploads';
import { dayLabel } from '@/lib/events';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { getApiError } from '@/lib/utils';

/** "2026-12-10T18:00" in Lagos time, for a datetime-local field. */
function toLagosInput(iso: string | null): string {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/** A datetime-local value read as Lagos time (UTC+1, no daylight saving), as an ISO instant. */
const fromLagosInput = (value: string) => new Date(`${value}:00+01:00`).toISOString();

function nextDay(days: EventDay[]): EventDay {
  const last = days[days.length - 1];
  if (!last) {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return { date: d.toISOString().slice(0, 10), startsAt: '10:00', endsAt: '18:00' };
  }
  const d = new Date(`${last.date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return { date: d.toISOString().slice(0, 10), startsAt: last.startsAt, endsAt: last.endsAt };
}

/** The event's details: what attendees and businesses see, the days it runs, and when businesses can apply. */
export default function OrganiserDetails({ event }: { event: OrganiserEvent }) {
  const qc = useQueryClient();
  const [name, setName] = useState(event.name);
  const [description, setDescription] = useState(event.description ?? '');
  const [venue, setVenue] = useState(event.venue ?? '');
  const [bannerUrl, setBannerUrl] = useState(event.bannerUrl ?? '');
  const [days, setDays] = useState<EventDay[]>(event.days);
  const [applicationsOpen, setApplicationsOpen] = useState(event.applicationsOpen);
  const [closeAt, setCloseAt] = useState(toLagosInput(event.applicationsCloseAt));
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = useMutation({
    mutationFn: () => eventsApi.update(event.slug, {
      name, description, venue, bannerUrl, days, applicationsOpen,
      ...(closeAt ? { applicationsCloseAt: fromLagosInput(closeAt) } : { clearApplicationsCloseAt: true }),
    }),
    onSuccess: (next) => {
      qc.setQueryData(['organiser-event', event.slug], next);
      setDays(next.days);
      toast.success('Saved.');
    },
    onError: (e) => toast.error(getApiError(e, 'Couldn’t save. Check the details and try again.')),
  });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      setBannerUrl(await uploadsApi.uploadFile(file));
    } catch (e) {
      toast.error(getApiError(e, 'That picture couldn’t be uploaded.'));
    } finally {
      setUploading(false);
    }
  };

  const setDay = (i: number, patch: Partial<EventDay>) => setDays((all) => all.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const daysChanged = JSON.stringify(days) !== JSON.stringify(event.days);

  return (
    <form className="max-w-3xl space-y-6" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Section title="About the event" text="What attendees see at the top of the market, and businesses see when they apply.">
        <Field label="Name" htmlFor="ev-name">
          <Input id="ev-name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Venue" htmlFor="ev-venue">
          <Input id="ev-venue" value={venue} maxLength={200} onChange={(e) => setVenue(e.target.value)} placeholder="e.g. Eko Convention Centre, Victoria Island, Lagos" />
        </Field>
        <Field label="Description" htmlFor="ev-desc" optional>
          <Textarea id="ev-desc" rows={4} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What the event is, who it's for, and what attendees can expect" />
        </Field>
        <Field label="Banner" optional>
          <div className="space-y-2">
            <div className="relative flex aspect-[3/1] w-full items-center justify-center overflow-hidden rounded-xl bg-(--d-muted-bg)">
              {bannerUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- a preview of the organiser's own upload
                <img src={bannerUrl} alt="Event banner" className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm text-(--d-faint)">A wide picture, about 1500 × 500</span>
              )}
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
                <ImagePlus className="mr-1.5 h-4 w-4" aria-hidden="true" /> {uploading ? 'Uploading…' : bannerUrl ? 'Change banner' : 'Upload banner'}
              </Button>
              {bannerUrl && <Button type="button" variant="ghost" size="sm" onClick={() => setBannerUrl('')}>Remove</Button>}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </Field>
      </Section>

      <Section title="Event days" text="Each day the event runs, with its opening hours (Lagos time). The days don’t have to follow one another.">
        {days.length === 0 && <p className="text-sm text-(--d-muted)">No days yet.</p>}
        <ul className="space-y-3">
          {days.map((d, i) => (
            <li key={i} className="flex flex-wrap items-end gap-3 rounded-xl bg-(--d-muted-bg) p-3">
              <label className="min-w-44 flex-[1.4] basis-full text-xs font-medium text-(--d-muted) sm:basis-0">
                Day {i + 1}{d.date && <span className="ml-1 font-normal text-(--d-faint)">{dayLabel(d.date)}</span>}
                <Input type="date" value={d.date} onChange={(e) => setDay(i, { date: e.target.value })} required className="mt-1 bg-(--d-surface)" />
              </label>
              <label className="min-w-28 flex-1 text-xs font-medium text-(--d-muted)">Opens
                <Input type="time" value={d.startsAt} onChange={(e) => setDay(i, { startsAt: e.target.value })} required className="mt-1 bg-(--d-surface)" />
              </label>
              <label className="min-w-28 flex-1 text-xs font-medium text-(--d-muted)">Closes
                <Input type="time" value={d.endsAt} onChange={(e) => setDay(i, { endsAt: e.target.value })} required className="mt-1 bg-(--d-surface)" />
              </label>
              <Button type="button" variant="ghost" size="sm" onClick={() => setDays((all) => all.filter((_, j) => j !== i))} aria-label={`Remove day ${i + 1}`}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" size="sm" onClick={() => setDays((all) => [...all, nextDay(all)])} disabled={days.length >= 14}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Add a day
        </Button>
        {daysChanged && event.status === 'LIVE' && event.counts.approved > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-300">When you save, the {event.counts.approved} approved {event.counts.approved === 1 ? 'business is' : 'businesses are'} emailed the new days.</p>
        )}
      </Section>

      <Section title="Applications" text="Whether businesses can apply through your link. Applications also stop when the event ends.">
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm font-medium">Accept applications</span>
            <span className="block text-sm text-(--d-muted)">{event.status === 'LIVE' ? 'Businesses can apply through the link.' : 'Takes effect once the event is published.'}</span>
          </span>
          <Switch checked={applicationsOpen} onCheckedChange={(v: boolean) => setApplicationsOpen(v)} aria-label="Accept applications" />
        </label>
        <Field label="Close applications on" htmlFor="ev-close" optional>
          <div className="flex items-center gap-2">
            <Input id="ev-close" type="datetime-local" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} className="max-w-xs" />
            {closeAt && <Button type="button" variant="ghost" size="sm" onClick={() => setCloseAt('')}>Clear</Button>}
          </div>
          <p className="mt-1 text-xs text-(--d-faint)">Lagos time. Leave empty to accept applications until the event ends.</p>
        </Field>
      </Section>

      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" size="lg" disabled={save.isPending || uploading} className="shadow-lg">{save.isPending ? 'Saving…' : 'Save changes'}</Button>
      </div>
    </form>
  );
}

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl bg-(--d-surface) p-5 shadow-card-md sm:p-6">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-(--d-muted)">{text}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, optional, children }: { label: string; htmlFor?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium">
        {label}{optional && <span className="ml-1 font-normal text-(--d-faint)">(optional)</span>}
      </label>
      {children}
    </div>
  );
}
