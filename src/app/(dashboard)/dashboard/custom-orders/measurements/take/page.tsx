'use client';

import Link from 'next/link';
import { Suspense, useDeferredValue, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import PageHeader from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { measurementsApi, type MeasuredPerson, type MeasureTemplate } from '@/lib/api/custom-orders';
import { Avatar, Card, Field, inputCls, primaryBtn, secondaryBtn } from '@/components/features/custom-orders/ui';
import { cn, getApiError } from '@/lib/utils';

export default function TakeMeasurementsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <Take />
    </Suspense>
  );
}

/**
 * Taking measurements at a fitting: pick (or add) the customer and who it's for, pick a form, type the numbers.
 * Each save is one garment; the customer gets the measurements in their Shelflyd account.
 */
function Take() {
  const params = useSearchParams();
  const router = useRouter();
  const personId = Number(params.get('person')) || null;

  if (!personId) return <ChoosePerson onChosen={(id) => router.replace(`/dashboard/custom-orders/measurements/take?person=${id}`)} />;
  return <MeasureForm personId={personId} onSwitch={(id) => router.replace(`/dashboard/custom-orders/measurements/take?person=${id}`)} />;
}

function ChoosePerson({ onChosen }: { onChosen: (id: number) => void }) {
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim());
  const { data: people } = useQuery({ queryKey: ['measure-people', q], queryFn: () => measurementsApi.people(q), enabled: q.length >= 2 });
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [forSomeoneElse, setForSomeoneElse] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');

  const add = useMutation({
    mutationFn: () => measurementsApi.addPerson({
      contactName: contactName.trim(), phone: phone.trim() || undefined, email: email.trim() || undefined,
      name: forSomeoneElse ? name.trim() : undefined, relation: forSomeoneElse ? relation.trim() || undefined : undefined,
    }),
    onSuccess: (p) => onChosen(p.id),
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add the customer.')),
  });

  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders/measurements" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Measurements</Link>
      <PageHeader title="Take measurements" subtitle="Find the customer, or add them if they're new." />

      <Card title="Measured before?">
        <label className="relative block">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--d-muted)" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name, phone or email" className={cn(inputCls, 'pl-9')} />
        </label>
        {q.length >= 2 && (
          (people ?? []).length === 0 ? <p className="text-sm text-(--d-muted)">No one you&apos;ve measured matches. Add them below.</p> : (
            <ul className="divide-y divide-(--d-line) rounded-xl border border-(--d-line)">
              {(people ?? []).slice(0, 8).map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onChosen(p.id)} className="flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-(--d-surface-2)">
                    <Avatar name={p.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}{p.relation ? ` (${p.relation.toLowerCase()} of ${p.contactName})` : ''}</span>
                      <span className="block truncate text-xs text-(--d-muted)">{[p.phone, p.email].filter(Boolean).join(' · ')}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )
        )}
      </Card>

      <Card title="New customer">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" className="sm:col-span-2"><input value={contactName} onChange={(e) => setContactName(e.target.value)} maxLength={120} className={inputCls} placeholder="Tunde Bakare" /></Field>
          <Field label="Phone"><input value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={40} inputMode="tel" className={inputCls} placeholder="0803 123 4567" /></Field>
          <Field label="Email (optional)" hint="So they get their measurements and order updates"><input value={email} onChange={(e) => setEmail(e.target.value)} maxLength={160} type="email" className={inputCls} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={forSomeoneElse} onChange={(e) => setForSomeoneElse(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" />
          The measurements are for someone else (a child, husband…)
        </label>
        {forSomeoneElse && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Their name"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputCls} placeholder="Dayo" /></Field>
            <Field label="Who they are (optional)"><input value={relation} onChange={(e) => setRelation(e.target.value)} maxLength={40} className={inputCls} placeholder="Son" /></Field>
          </div>
        )}
        <button type="button" className={primaryBtn} disabled={add.isPending || !contactName.trim() || (!phone.trim() && !email.trim()) || (forSomeoneElse && !name.trim())}
          onClick={() => add.mutate()}>
          {add.isPending ? 'Adding…' : 'Continue to measurements'}
        </button>
      </Card>
    </div>
  );
}

interface FieldRow { label: string; value: string; custom?: boolean }

function MeasureForm({ personId, onSwitch }: { personId: number; onSwitch: (id: number) => void }) {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ['measure-person', personId], queryFn: () => measurementsApi.person(personId), retry: false });
  const { data: templates } = useQuery({ queryKey: ['measure-templates'], queryFn: measurementsApi.templates });
  const [templateName, setTemplateName] = useState<string | null>(null);
  const [unit, setUnit] = useState<'IN' | 'CM'>('IN');
  const [rows, setRows] = useState<FieldRow[]>([]);
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState<string[]>([]);
  const [addingOther, setAddingOther] = useState(false);

  const template: MeasureTemplate | undefined = useMemo(
    () => (templates ?? []).find((t) => t.name === templateName) ?? (templates ?? [])[0], [templates, templateName]);

  // The last set of this garment, for "was 41" next to each field.
  const previous = useMemo(() => {
    if (!data || !template) return undefined;
    return data.person.latest.find((s) => s.garment.toLowerCase() === template.name.toLowerCase());
  }, [data, template]);

  // A fresh form whenever the garment changes, or its last set does (after a save): fields empty, last values as hints.
  const formKey = template ? `${template.name}|${previous?.id ?? ''}` : '';
  const [rowsFor, setRowsFor] = useState('');
  if (template && formKey !== rowsFor) {
    setRowsFor(formKey);
    const prevExtras = (previous?.values ?? []).filter((v) => !template.fields.some((f) => f.toLowerCase() === v.label.toLowerCase()));
    setRows([...template.fields.map((f) => ({ label: f, value: '' })), ...prevExtras.map((v) => ({ label: v.label, value: '', custom: true }))]);
    if (previous) setUnit(previous.unit);
    setNotes('');
  }

  const save = useMutation({
    mutationFn: () => measurementsApi.addSet(personId, {
      garment: template!.name, unit, notes: notes.trim() || undefined,
      values: rows.filter((r) => r.label.trim() && r.value.trim()).map((r) => ({ label: r.label.trim(), value: r.value.trim() })),
    }),
    onSuccess: () => {
      setSaved((s) => [...new Set([...s, template!.name])]);
      qc.invalidateQueries({ queryKey: ['measure-person', personId] });
      qc.invalidateQueries({ queryKey: ['measure-people'] });
      toast.success(`${template!.name} saved.`);
    },
    onError: (e) => toast.error(getApiError(e, 'We couldn’t save the measurements.')),
  });

  if (isLoading || !templates) return <Skeleton className="h-96 rounded-2xl" />;
  if (isError || !data) return <p className="text-sm text-(--d-muted)">We couldn&apos;t find that customer.</p>;
  const p = data.person;
  const filled = rows.some((r) => r.value.trim());

  return (
    <div className="max-w-2xl space-y-5">
      <Link href="/dashboard/custom-orders/measurements" className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)"><ArrowLeft className="h-4 w-4" aria-hidden="true" /> Measurements</Link>
      <PageHeader title="Take measurements" subtitle={p.relation ? `${p.name}, ${p.relation.toLowerCase()} of ${p.contactName}` : p.contactName ?? p.name} />

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-(--d-surface) p-4 shadow-card-md">
        <Avatar name={p.name} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{p.name}</p>
          <p className="truncate text-sm text-(--d-muted)">{[p.phone, p.email].filter(Boolean).join(' · ')}{p.claimed ? ' · has a Shelflyd account' : ''}</p>
        </div>
        <button type="button" className={secondaryBtn} onClick={() => setAddingOther(true)}><Plus className="h-4 w-4" aria-hidden="true" /> Someone else for {p.contactName?.split(' ')[0] ?? 'them'}</button>
      </div>
      {addingOther && <OtherPerson contact={p} onDone={(id) => { setAddingOther(false); onSwitch(id); }} onCancel={() => setAddingOther(false)} />}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-(--d-ink-3)">Form</p>
          <div className="inline-flex rounded-lg bg-(--d-muted-bg) p-0.5" role="radiogroup" aria-label="Unit">
            {(['IN', 'CM'] as const).map((u) => (
              <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)}
                className={cn('h-8 rounded-md px-3 text-xs font-semibold', unit === u ? 'bg-(--d-surface) text-(--d-ink) shadow-sm' : 'text-(--d-muted)')}>
                {u === 'IN' ? 'inches' : 'cm'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {templates.map((t) => {
            const active = template?.name === t.name;
            return (
              <button key={t.name} type="button" onClick={() => setTemplateName(t.name)} aria-pressed={active}
                className={cn('inline-flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-medium',
                  active ? 'border-2 border-(--d-accent) bg-(--d-accent-soft) text-(--d-accent)' : 'border border-(--d-line) bg-(--d-surface) text-(--d-ink-2)')}>
                {saved.includes(t.name) && <Check className="h-3.5 w-3.5" aria-label="saved" />}{t.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {rows.map((r, i) => {
            const before = previous?.values.find((v) => v.label.toLowerCase() === r.label.toLowerCase())?.value;
            return (
              <div key={`${r.label}-${i}`} className="flex flex-col gap-1">
                {r.custom ? (
                  <div className="flex items-center gap-1">
                    <input aria-label="Measurement name" value={r.label} placeholder="Name" maxLength={40}
                      onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                      className="h-6 min-w-0 flex-1 rounded border-0 bg-transparent p-0 text-sm font-medium text-(--d-accent) outline-none focus-visible:ring-2 focus-visible:ring-(--d-accent)" />
                    <button type="button" aria-label={`Remove ${r.label || 'field'}`} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="text-(--d-muted) hover:text-(--d-ink)"><X className="h-3.5 w-3.5" /></button>
                  </div>
                ) : <label htmlFor={`m-${i}`} className="text-sm font-medium text-(--d-ink-3)">{r.label}</label>}
                <input id={`m-${i}`} aria-label={r.custom ? r.label || 'Measurement' : undefined} value={r.value} inputMode="decimal" maxLength={12}
                  onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                  className={cn(inputCls, 'text-base font-semibold tabular-nums')} placeholder={before ?? ''} />
                {before && <span className="text-[11px] text-(--d-muted)">was {before}</span>}
              </div>
            );
          })}
          <button type="button" onClick={() => setRows((rs) => [...rs, { label: '', value: '', custom: true }])}
            className="mt-6 h-11 rounded-xl border border-dashed border-(--d-faint) text-sm font-medium text-(--d-ink-3) hover:bg-(--d-surface-2)">+ Add a field</button>
        </div>

        <Field label="Notes for the cutter (optional)">
          <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} className={inputCls} placeholder="Likes it loose at the stomach" />
        </Field>

        <div className="flex items-start gap-2.5 rounded-xl bg-(--d-accent-soft) p-3 text-sm text-(--d-ink-2)">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-(--d-accent)" aria-hidden="true" />
          <p>These go into {p.relation ? `${p.contactName?.split(' ')[0]}'s` : `${p.name}'s`} Shelflyd account. They can see and share them, and you can always see and update them.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={primaryBtn} disabled={!filled || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Saving…' : `Save ${template?.name ?? 'measurements'}`}
          </button>
          <Link href={`/dashboard/custom-orders/new?person=${personId}`} className={secondaryBtn}>Start an order</Link>
        </div>
      </Card>
    </div>
  );
}

function OtherPerson({ contact, onDone, onCancel }: { contact: MeasuredPerson; onDone: (id: number) => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const add = useMutation({
    mutationFn: () => measurementsApi.addPerson({ contactName: contact.contactName ?? contact.name, phone: contact.phone ?? undefined,
      email: contact.email ?? undefined, name: name.trim(), relation: relation.trim() || undefined }),
    onSuccess: (p) => onDone(p.id),
    onError: (e) => toast.error(getApiError(e, 'We couldn’t add them.')),
  });
  return (
    <Card title={`Someone else for ${contact.contactName ?? contact.name}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Their name"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputCls} placeholder="Dayo" /></Field>
        <Field label="Who they are (optional)"><input value={relation} onChange={(e) => setRelation(e.target.value)} maxLength={40} className={inputCls} placeholder="Son" /></Field>
      </div>
      <div className="flex gap-2">
        <button type="button" className={primaryBtn} disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}>Add and measure</button>
        <button type="button" className={secondaryBtn} onClick={onCancel}>Cancel</button>
      </div>
    </Card>
  );
}
