'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import ProductImagesField from '@/components/features/products/product-images-field';
import { measurementsApi, type CustomStyle, type SaveStyle } from '@/lib/api/custom-orders';
import { cn } from '@/lib/utils';
import { Card, Field, inputCls, primaryBtn } from './ui';

type OptDraft = { name: string; note: string; price: string; fabricByStore: boolean };

const STARTER: OptDraft[] = [
  { name: 'Fabric included', note: '', price: '', fabricByStore: true },
  { name: 'Bring your fabric', note: '', price: '', fabricByStore: false },
];

const num = (s: string) => Number(s.replace(/[^\d.]/g, '')) || 0;

/** A made-to-measure style: photos, what's included at what price, the measurements it needs and how long it takes. */
export default function StyleForm({ style, saving, onSave, extra }: { style?: CustomStyle; saving: boolean; onSave: (body: SaveStyle) => void; extra?: React.ReactNode }) {
  const { data: templates } = useQuery({ queryKey: ['measure-templates'], queryFn: measurementsApi.templates });
  const [name, setName] = useState(style?.name ?? '');
  const [description, setDescription] = useState(style?.description ?? '');
  const [photos, setPhotos] = useState<string[]>(style?.photos ?? []);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [options, setOptions] = useState<OptDraft[]>(style
    ? style.options.map((o) => ({ name: o.name, note: o.note ?? '', price: String(o.price), fabricByStore: o.fabricByStore }))
    : STARTER);
  const [garments, setGarments] = useState<string[]>(style?.garments ?? []);
  const [workDays, setWorkDays] = useState(String(style?.workDays ?? 14));
  const [listed, setListed] = useState(style?.listed ?? true);

  const setOpt = (i: number, patch: Partial<OptDraft>) => setOptions((l) => l.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const days = Math.min(180, Math.max(1, Math.round(num(workDays)) || 14));
  const problem = !name.trim() ? 'Name the style'
    : options.length === 0 || options.some((o) => !o.name.trim() || num(o.price) <= 0) ? 'Give each option a name and price'
    : photos.length === 0 ? 'Add a photo'
    : null;

  return (
    <div className="space-y-4">
      <Card title="The style">
        <Field label="Name"><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputCls} placeholder="Senator kaftan" /></Field>
        <Field label="Photos" hint="The first one shows on your store">
          <ProductImagesField value={photos} onChange={setPhotos} onBusyChange={setPhotosBusy} />
        </Field>
        <Field label="Description (optional)">
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} rows={3} className={cn(inputCls, 'h-auto py-2.5')} placeholder="Two-piece senator with embroidery at the neck and cuffs" />
        </Field>
      </Card>

      <Card title="Options and prices" action={options.length < 4 ? (
        <button type="button" onClick={() => setOptions((l) => [...l, { name: '', note: '', price: '', fabricByStore: false }])} className="inline-flex items-center gap-1 text-sm font-semibold text-(--d-accent)">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add option
        </button>
      ) : undefined}>
        {options.map((o, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-(--d-line) p-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px]">
              <Field label="Option"><input value={o.name} onChange={(e) => setOpt(i, { name: e.target.value })} maxLength={60} className={inputCls} placeholder="Fabric included" /></Field>
              <Field label="Price (₦)"><input value={o.price} onChange={(e) => setOpt(i, { price: e.target.value })} inputMode="numeric" className={cn(inputCls, 'font-semibold tabular-nums')} placeholder="60000" /></Field>
            </div>
            <Field label="Note for customers (optional)"><input value={o.note} onChange={(e) => setOpt(i, { note: e.target.value })} maxLength={160} className={inputCls} placeholder={o.fabricByStore ? 'Choose from our cashmere colours' : 'Bring 4 yards'} /></Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={o.fabricByStore} onChange={(e) => setOpt(i, { fabricByStore: e.target.checked })} className="h-4 w-4 accent-(--d-accent)" />
                You supply the fabric
              </label>
              {options.length > 1 && (
                <button type="button" onClick={() => setOptions((l) => l.filter((_, j) => j !== i))} className="inline-flex items-center gap-1 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </Card>

      <Card title="Measurements and time">
        <div className="space-y-2">
          <p className="text-sm font-medium text-(--d-ink-2)">Measurements it needs</p>
          <div className="flex flex-wrap gap-2">
            {(templates ?? []).map((t) => (
              <button key={t.name} type="button" aria-pressed={garments.includes(t.name)} onClick={() => setGarments((g) => (g.includes(t.name) ? g.filter((x) => x !== t.name) : [...g, t.name]))}
                className={cn('h-10 rounded-full px-4 text-sm font-semibold', garments.includes(t.name) ? 'bg-(--d-strong) text-white' : 'border border-(--d-line) bg-(--d-surface)')}>
                {t.name}
              </button>
            ))}
          </div>
          <p className="text-xs text-(--d-muted)">Customers who measure themselves fill in these forms.</p>
        </div>
        <Field label="Days it usually takes" hint="From order to ready. Your weekly limit can push the date later." className="max-w-xs">
          <input value={workDays} onChange={(e) => setWorkDays(e.target.value.replace(/\D/g, '').slice(0, 3))} inputMode="numeric" className={cn(inputCls, 'tabular-nums')} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} className="h-4 w-4 accent-(--d-accent)" />
          Show on my store
        </label>
      </Card>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-(--d-surface) p-5 shadow-card-md">
        <button type="button" className={primaryBtn} disabled={saving || photosBusy || !!problem}
          onClick={() => onSave({
            name: name.trim(),
            description: description.trim() || undefined,
            photos,
            options: options.map((o) => ({ name: o.name.trim(), note: o.note.trim() || undefined, price: num(o.price), fabricByStore: o.fabricByStore })),
            garments,
            workDays: days,
            listed,
          })}>
          {saving ? 'Saving…' : problem ?? (style ? 'Save changes' : 'Add style')}
        </button>
        {extra}
      </div>
    </div>
  );
}
