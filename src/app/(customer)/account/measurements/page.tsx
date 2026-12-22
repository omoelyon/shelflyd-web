'use client';

import Link from 'next/link';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Copy, Link2, Plus, Ruler, Store, X } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { dayOf, measurementsApi, unitLabel, type MyPerson } from '@/lib/api/custom-orders';
import { cn, getApiError } from '@/lib/utils';

const input = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary';
const btn = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50';
const btn2 = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-muted/50 disabled:opacity-50';

export default function MyMeasurementsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-8"><Skeleton className="h-96 rounded-2xl" /></div>}>
      <MyMeasurements />
    </Suspense>
  );
}

/**
 * The customer's measurements, theirs to keep: every set tailors took (and any they took themselves), for them and the
 * people they measure for, with who can see them. They can share with another store on Shelflyd, send a link that
 * works for a week, or stop sharing.
 */
function MyMeasurements() {
  const qc = useQueryClient();
  const claimToken = useSearchParams().get('claim');
  const claimed = useRef(false);
  const { data: people, isLoading } = useQuery({ queryKey: ['my-measurements'], queryFn: measurementsApi.mine });
  const [picked, setPicked] = useState(0);
  const [adding, setAdding] = useState(false);

  const claim = useMutation({
    mutationFn: (t: string) => measurementsApi.claim(t),
    onSuccess: (list) => { qc.setQueryData(['my-measurements'], list); toast.success('Your measurements are in your account.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add those measurements.')),
    onSettled: () => window.history.replaceState(null, '', '/account/measurements'),
  });
  useEffect(() => {
    if (claimToken && !claimed.current) { claimed.current = true; claim.mutate(claimToken); }
  }, [claimToken, claim]);

  const list = people ?? [];
  const person = list[Math.min(picked, Math.max(0, list.length - 1))];

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <Link href="/account" className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account</Link>
      <div>
        <h1 className="text-2xl font-bold">My measurements</h1>
        <p className="mt-1 text-sm text-muted-foreground">Yours to keep. Tailors who measure you can always see and update them, and you can share them with others.</p>
      </div>

      {isLoading || claim.isPending ? <Skeleton className="h-72 rounded-2xl" /> : (
        <>
          <div className="flex flex-wrap gap-2">
            {list.map((p, i) => (
              <button key={p.ids.join('-')} type="button" onClick={() => setPicked(i)} aria-pressed={person === p}
                className={cn('h-10 rounded-full px-4 text-sm font-semibold', person === p ? 'bg-foreground text-background' : 'border border-border')}>
                {p.name}{p.relation ? ` (${p.relation.toLowerCase()})` : ''}
              </button>
            ))}
            <button type="button" onClick={() => setAdding(true)} className="h-10 rounded-full border border-dashed border-border px-4 text-sm font-medium text-muted-foreground">+ Add someone</button>
          </div>
          {adding && <AddPerson onDone={(i) => { setAdding(false); setPicked(i); }} onCancel={() => setAdding(false)} count={list.length} />}
          {!person ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No measurements yet. When a tailor on Shelflyd measures you, they show up here.
            </p>
          ) : <PersonPanel key={person.ids.join('-')} person={person} />}
        </>
      )}
    </div>
  );
}

function PersonPanel({ person: p }: { person: MyPerson }) {
  const qc = useQueryClient();
  const [store, setStore] = useState('');
  const [link, setLink] = useState<{ url: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const older = p.history.filter((s) => !p.latest.some((l) => l.id === s.id));
  const update = (list: MyPerson[]) => qc.setQueryData(['my-measurements'], list);

  const share = useMutation({
    mutationFn: () => measurementsApi.share(p.ids, store.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\.shelflyd\.shop.*$/, '')),
    onSuccess: (l) => { update(l); setStore(''); toast.success('Shared.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t find that store.')),
  });
  const unshare = useMutation({
    mutationFn: (businessId: number) => measurementsApi.unshare(p.ids, businessId),
    onSuccess: (l) => { update(l); toast.success('Stopped sharing.'); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t stop sharing.')),
  });
  const makeLink = useMutation({
    mutationFn: () => measurementsApi.link(p.ids),
    onSuccess: (l) => setLink(l),
    onError: (e) => toast.error(getApiError(e, 'We couldn’t make a link.')),
  });

  return (
    <div className="space-y-4">
      {p.latest.length === 0 && <p className="text-sm text-muted-foreground">No measurements for {p.name} yet.</p>}
      {p.latest.map((s) => (
        <Card key={s.id}>
          <CardHeader className="pb-2">
            <CardTitle className="flex flex-wrap items-baseline justify-between gap-2 text-base">
              <span>{s.garment}</span>
              <span className="text-xs font-normal text-muted-foreground">{s.takenBy} · {dayOf(s.takenAt)} · {unitLabel(s.unit)}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <dl className="grid grid-cols-3 gap-2">
              {s.values.map((v) => (
                <div key={v.label} className="rounded-xl bg-muted/50 px-3 py-2">
                  <dt className="text-xs text-muted-foreground">{v.label}</dt>
                  <dd className="text-base font-bold tabular-nums">{v.value}</dd>
                </div>
              ))}
            </dl>
            {s.notes && <p className="text-sm text-muted-foreground">{s.notes}</p>}
          </CardContent>
        </Card>
      ))}
      {older.length > 0 && (
        <details className="rounded-2xl border border-border p-4">
          <summary className="cursor-pointer text-sm font-semibold">Earlier measurements ({older.length})</summary>
          <ul className="mt-3 space-y-2 text-sm">
            {older.map((s) => <li key={s.id}><strong>{s.garment}</strong> · {s.takenBy} · {dayOf(s.takenAt)}<br /><span className="text-muted-foreground">{s.values.map((v) => `${v.label} ${v.value}`).join(' · ')}</span></li>)}
          </ul>
        </details>
      )}
      {measuring ? <MeasureMyself personId={p.ids[0]} onDone={() => setMeasuring(false)} /> : (
        <button type="button" className={btn2} onClick={() => setMeasuring(true)}><Ruler className="h-4 w-4" aria-hidden="true" /> Add measurements yourself</button>
      )}

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Who can see these</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {p.access.length === 0 && <p className="text-sm text-muted-foreground">Only you.</p>}
          {p.access.map((a) => (
            <div key={a.businessId} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted"><Store className="h-4 w-4" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{a.name}</p>
                <p className="text-xs text-muted-foreground">{a.took ? 'Measured you · can see and update' : `You shared${a.since ? ` · ${dayOf(a.since)}` : ''}`}</p>
              </div>
              {!a.took && (
                <button type="button" disabled={unshare.isPending} onClick={() => unshare.mutate(a.businessId)} className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-rose-700 dark:text-rose-400">Stop sharing</button>
              )}
            </div>
          ))}
          <div className="space-y-2 border-t border-border pt-3">
            <label className="text-sm font-medium" htmlFor="share-store">Share with a tailor on Shelflyd</label>
            <div className="flex gap-2">
              <input id="share-store" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Their store address, e.g. djoddysplace" className={input} />
              <button type="button" className={btn} disabled={!store.trim() || share.isPending} onClick={() => share.mutate()}>Share</button>
            </div>
          </div>
          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-sm font-medium">Send a link to anyone</p>
            {link ? (
              <div className="flex flex-wrap items-center gap-2">
                <input readOnly value={link.url} aria-label="Share link" className={cn(input, 'flex-1 text-xs')} onFocus={(e) => e.currentTarget.select()} />
                <button type="button" className={btn2} onClick={async () => { try { await navigator.clipboard.writeText(link.url); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* select and copy */ } }}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}
                </button>
                <p className="w-full text-xs text-muted-foreground">Works until {dayOf(link.expiresAt)}. It shows {p.name}&apos;s latest measurements, nothing else.</p>
              </div>
            ) : (
              <button type="button" className={btn2} disabled={makeLink.isPending} onClick={() => makeLink.mutate()}><Link2 className="h-4 w-4" aria-hidden="true" /> Make a share link</button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AddPerson({ onDone, onCancel, count }: { onDone: (index: number) => void; onCancel: () => void; count: number }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const add = useMutation({
    mutationFn: () => measurementsApi.addMyPerson({ name: name.trim(), relation: relation.trim() || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-measurements'] }); onDone(count); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add them.')),
  });
  return (
    <div className="grid gap-2 rounded-2xl border border-border p-4 sm:grid-cols-[1fr_1fr_auto_auto]">
      <input aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Name, e.g. Dayo" className={input} />
      <input aria-label="Who they are" value={relation} onChange={(e) => setRelation(e.target.value)} maxLength={40} placeholder="Who, e.g. Son" className={input} />
      <button type="button" className={btn} disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}><Plus className="h-4 w-4" aria-hidden="true" /> Add</button>
      <button type="button" aria-label="Cancel" className={btn2} onClick={onCancel}><X className="h-4 w-4" /></button>
    </div>
  );
}

const SELF_FORMS: Record<string, string[]> = {
  'Kaftan top': ['Neck', 'Shoulder', 'Chest', 'Stomach', 'Top length', 'Sleeve length', 'Round sleeve'],
  Trouser: ['Waist', 'Hip', 'Thigh', 'Knee', 'Bottom', 'Trouser length'],
  Blouse: ['Bust', 'Under bust', 'Waist', 'Shoulder', 'Blouse length', 'Sleeve length'],
  Gown: ['Bust', 'Waist', 'Hip', 'Shoulder', 'Gown length', 'Sleeve length'],
};

function MeasureMyself({ personId, onDone }: { personId: number; onDone: () => void }) {
  const qc = useQueryClient();
  const [garment, setGarment] = useState('Kaftan top');
  const [unit, setUnit] = useState<'IN' | 'CM'>('IN');
  const [values, setValues] = useState<Record<string, string>>({});
  const fields = SELF_FORMS[garment];
  const save = useMutation({
    mutationFn: () => measurementsApi.addMySet(personId, { garment, unit, values: fields.filter((f) => values[f]?.trim()).map((f) => ({ label: f, value: values[f].trim() })) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-measurements'] }); toast.success('Saved.'); onDone(); },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save them.')),
  });
  return (
    <div className="space-y-3 rounded-2xl border border-border p-4">
      <p className="text-sm text-muted-foreground">Measure with a soft tape over light clothing, the tape snug but not tight. Your tailor can check them.</p>
      <div className="flex flex-wrap gap-2">
        {Object.keys(SELF_FORMS).map((g) => (
          <button key={g} type="button" aria-pressed={garment === g} onClick={() => setGarment(g)}
            className={cn('h-9 rounded-full px-3 text-sm', garment === g ? 'bg-foreground text-background' : 'border border-border')}>{g}</button>
        ))}
        <div className="ml-auto inline-flex rounded-lg bg-muted p-0.5" role="radiogroup" aria-label="Unit">
          {(['IN', 'CM'] as const).map((u) => (
            <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)}
              className={cn('h-8 rounded-md px-3 text-xs font-semibold', unit === u ? 'bg-background shadow-sm' : 'text-muted-foreground')}>{u === 'IN' ? 'inches' : 'cm'}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {fields.map((f) => (
          <label key={f} className="flex flex-col gap-1 text-sm">
            <span className="text-muted-foreground">{f}</span>
            <input value={values[f] ?? ''} onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))} inputMode="decimal" maxLength={12} className={cn(input, 'font-semibold tabular-nums')} />
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={!fields.some((f) => values[f]?.trim()) || save.isPending} onClick={() => save.mutate()}>Save {garment}</button>
        <button type="button" className={btn2} onClick={onDone}>Cancel</button>
      </div>
    </div>
  );
}
