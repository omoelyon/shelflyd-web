'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import ProductImagesField from '@/components/features/products/product-images-field';
import { measurementsApi, type AsoEbiGroup, type SaveGroup } from '@/lib/api/custom-orders';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import { Card, Field, inputCls, primaryBtn, secondaryBtn } from './ui';

type PkgDraft = { name: string; note: string; price: string; fabricByStore: boolean };

const STARTER_PACKAGES: PkgDraft[] = [
  { name: 'Fabric and sewing', note: 'Group fabric included', price: '', fabricByStore: true },
  { name: 'Sewing only', note: 'You bring the fabric', price: '', fabricByStore: false },
];

const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0;

/** An aso-ebi group: the occasion, the style, what guests can choose, dates, and what they pay to join. */
export default function GroupForm({ group, saving, onSave }: { group?: AsoEbiGroup; saving: boolean; onSave: (body: SaveGroup) => void }) {
  const { data: templates } = useQuery({ queryKey: ['measure-templates'], queryFn: measurementsApi.templates });

  const [title, setTitle] = useState(group?.title ?? '');
  const [groupName, setGroupName] = useState(group?.groupName ?? '');
  const [styleNotes, setStyleNotes] = useState(group?.styleNotes ?? '');
  const [photos, setPhotos] = useState<string[]>(group?.photos ?? []);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [eventDate, setEventDate] = useState(group?.eventDate ?? '');
  const [joinBy, setJoinBy] = useState(group?.joinBy ?? '');
  const [readyBy, setReadyBy] = useState(group?.readyBy ?? '');
  const [coordinatorName, setCoordinatorName] = useState(group?.coordinatorName ?? '');
  const [coordinatorPhone, setCoordinatorPhone] = useState(group?.coordinatorPhone ?? '');
  const [expected, setExpected] = useState(group?.expectedCount ? String(group.expectedCount) : '');
  const [garments, setGarments] = useState<string[]>(group?.garments ?? []);
  const [packages, setPackages] = useState<PkgDraft[]>(group
    ? group.packages.map((p) => ({ name: p.name, note: p.note ?? '', price: String(p.price), fabricByStore: p.fabricByStore }))
    : STARTER_PACKAGES);
  const [payPercent, setPayPercent] = useState(String(group?.payPercent ?? 100));
  const [yards, setYards] = useState(group?.fabricYardsEach ? String(group.fabricYardsEach) : '');
  const [collectNote, setCollectNote] = useState(group?.collectNote ?? '');

  const setPkg = (i: number, patch: Partial<PkgDraft>) => setPackages((list) => list.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const toggleGarment = (name: string) => setGarments((g) => (g.includes(name) ? g.filter((x) => x !== name) : [...g, name]));
  const pct = Math.min(100, Math.max(10, Math.round(num(payPercent)) || 100));
  const anyStoreFabric = packages.some((p) => p.fabricByStore);

  const problem = !title.trim() ? 'Add the occasion'
    : packages.length === 0 || packages.some((p) => !p.name.trim() || num(p.price) <= 0) ? 'Give each package a name and price'
    : eventDate && readyBy && readyBy > eventDate ? 'The ready date is after the event'
    : eventDate && joinBy && joinBy > eventDate ? 'The join-by date is after the event'
    : readyBy && joinBy && joinBy > readyBy ? 'The join-by date is after the ready date'
    : null;

  const submit = () => onSave({
    title: title.trim(),
    groupName: groupName.trim() || undefined,
    styleNotes: styleNotes.trim() || undefined,
    photos,
    eventDate: eventDate || null,
    joinBy: joinBy || null,
    readyBy: readyBy || null,
    coordinatorName: coordinatorName.trim() || undefined,
    coordinatorPhone: coordinatorPhone.trim() || undefined,
    expectedCount: num(expected) ? Math.round(num(expected)) : null,
    garments,
    packages: packages.map((p) => ({ name: p.name.trim(), note: p.note.trim() || undefined, price: num(p.price), fabricByStore: p.fabricByStore })),
    payPercent: pct,
    fabricYardsEach: anyStoreFabric && num(yards) ? num(yards) : null,
    collectNote: collectNote.trim() || undefined,
  });

  return (
    <div className="space-y-4">
      <Card title="The occasion">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Occasion" className="sm:col-span-2"><input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inputCls} placeholder="Tolu and Adewale's wedding" /></Field>
          <Field label="Group (optional)" hint="Who's wearing it"><input value={groupName} onChange={(e) => setGroupName(e.target.value)} maxLength={60} className={inputCls} placeholder="Groomsmen" /></Field>
          <Field label="Number expected (optional)"><input value={expected} onChange={(e) => setExpected(e.target.value)} inputMode="numeric" maxLength={3} className={inputCls} placeholder="8" /></Field>
          <Field label="Coordinator (optional)" hint="Gets a link to see who has joined"><input value={coordinatorName} onChange={(e) => setCoordinatorName(e.target.value)} maxLength={80} className={inputCls} placeholder="Adewale Ogun" /></Field>
          <Field label="Coordinator's phone (optional)"><input value={coordinatorPhone} onChange={(e) => setCoordinatorPhone(e.target.value)} maxLength={40} inputMode="tel" className={inputCls} /></Field>
        </div>
      </Card>

      <Card title="The style">
        <Field label="Style photos" hint="Guests see the first one at the top of their page">
          <ProductImagesField value={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} />
        </Field>
        <Field label="Style notes (optional)">
          <textarea value={styleNotes} onChange={(e) => setStyleNotes(e.target.value)} maxLength={1000} rows={3} className={cn(inputCls, 'h-auto py-2.5')} placeholder="Matching cream kaftan and trouser with a wine cap" />
        </Field>
        <div className="space-y-2">
          <p className="text-sm font-medium text-(--d-ink-2)">Measurements guests give</p>
          <div className="flex flex-wrap gap-2">
            {(templates ?? []).map((t) => (
              <button key={t.name} type="button" aria-pressed={garments.includes(t.name)} onClick={() => toggleGarment(t.name)}
                className={cn('h-10 rounded-full px-4 text-sm font-semibold', garments.includes(t.name) ? 'bg-(--d-strong) text-white' : 'border border-(--d-line) bg-(--d-surface)')}>
                {t.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-(--d-muted)">Guests who measure themselves fill in these forms. Change the forms under Stages and forms.</p>
        </div>
      </Card>

      <Card title="Packages" action={packages.length < 4 ? (
        <button type="button" onClick={() => setPackages((l) => [...l, { name: '', note: '', price: '', fabricByStore: false }])} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add package
        </button>
      ) : undefined}>
        {packages.map((p, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-(--d-line) p-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
              <Field label="Package"><input value={p.name} onChange={(e) => setPkg(i, { name: e.target.value })} maxLength={60} className={inputCls} placeholder="Fabric, sewing and cap" /></Field>
              <Field label="Price (₦)"><input value={p.price} onChange={(e) => setPkg(i, { price: e.target.value })} inputMode="numeric" className={cn(inputCls, 'font-semibold tabular-nums')} placeholder="85000" /></Field>
            </div>
            <Field label="Note for guests (optional)"><input value={p.note} onChange={(e) => setPkg(i, { note: e.target.value })} maxLength={160} className={inputCls} placeholder={p.fabricByStore ? 'Group fabric included' : 'You bring 4 yards of the fabric'} /></Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={p.fabricByStore} onChange={(e) => setPkg(i, { fabricByStore: e.target.checked })} className="h-4 w-4 accent-(--d-accent)" />
                You supply the fabric
              </label>
              {packages.length > 1 && (
                <button type="button" onClick={() => setPackages((l) => l.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                </button>
              )}
            </div>
          </div>
        ))}
        {group && group.stats.joined > 0 && <p className="text-xs text-(--d-muted)">Guests who already joined keep the package and price they chose.</p>}
      </Card>

      <Card title="Dates and payment">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Event date"><input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className={inputCls} /></Field>
          <Field label="Join and pay by"><input type="date" value={joinBy} onChange={(e) => setJoinBy(e.target.value)} className={inputCls} /></Field>
          <Field label="Ready by"><input type="date" value={readyBy} onChange={(e) => setReadyBy(e.target.value)} className={inputCls} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pay to join (%)" hint={pct >= 100 ? 'Guests pay in full to join' : `Guests pay ${pct}% to join and the rest before collection`}>
            <input value={payPercent} onChange={(e) => setPayPercent(e.target.value)} inputMode="numeric" maxLength={3} className={cn(inputCls, 'tabular-nums')} />
          </Field>
          {anyStoreFabric && (
            <Field label="Yards of fabric per guest (optional)" hint="Works out how much fabric to buy">
              <input value={yards} onChange={(e) => setYards(e.target.value)} inputMode="decimal" maxLength={5} className={cn(inputCls, 'tabular-nums')} placeholder="5" />
            </Field>
          )}
        </div>
        <Field label="Collection or delivery (optional)"><input value={collectNote} onChange={(e) => setCollectNote(e.target.value)} maxLength={300} className={inputCls} placeholder="Collect in Ibadan, or we send by courier at your cost" /></Field>
        {packages.some((p) => num(p.price) > 0) && (
          <p className="text-sm text-(--d-muted)">
            Guests pay {packages.filter((p) => num(p.price) > 0).map((p) => `${formatMoney(Math.round((num(p.price) * pct) / 100))} for ${p.name.trim() || 'a package'}`).join(', ')} by transfer to your account, and you confirm each payment.
          </p>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
        <button type="button" className={primaryBtn} onClick={submit} disabled={saving || photosBusy || !!problem}>
          {saving ? 'Saving…' : problem ?? (group ? 'Save changes' : 'Create group')}
        </button>
        {!group && <span className="text-sm text-(--d-muted)">You&apos;ll get a link to share with the group.</span>}
        {group && <button type="button" className={secondaryBtn} onClick={() => history.back()}>Cancel</button>}
      </div>
    </div>
  );
}
